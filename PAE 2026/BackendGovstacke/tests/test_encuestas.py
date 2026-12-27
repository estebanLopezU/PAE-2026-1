"""Pruebas del cuestionario de liderazgo y grupos de interés."""

import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.cuestionario import instrumento as ins
from app.database import Base, get_db
from app.main import app
from app.models import Actor, EncuestaStakeholder, EncuestaActor
from app.security import get_current_user

ADMIN = {"email": "admin@prueba.co", "role": "admin", "name": "Admin"}
ANA = {"email": "ana@prueba.co", "role": "viewer", "name": "Ana"}
LUIS = {"email": "luis@prueba.co", "role": "viewer", "name": "Luis"}


@pytest.fixture()
def api():
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(bind=engine)
    Sesion = sessionmaker(bind=engine)
    db = Sesion()
    presidencia = Actor(nombre="Presidencia de la República", tipo="entidad_publica")
    unal = Actor(nombre="Universidad Nacional", tipo="universidad")
    db.add_all([presidencia, unal])
    db.commit()
    ids = {"presidencia": presidencia.id, "unal": unal.id}
    db.close()

    def _db():
        s = Sesion()
        try:
            yield s
        finally:
            s.close()

    usuario = {"actual": ANA}
    app.dependency_overrides[get_db] = _db
    app.dependency_overrides[get_current_user] = lambda: usuario["actual"]
    cliente = TestClient(app)
    cliente.ids = ids
    cliente.sesion = Sesion
    cliente.como = lambda u: usuario.__setitem__("actual", u)
    yield cliente
    app.dependency_overrides.clear()


def _ramas(tipo, poder, legitimidad, urgencia, frecuencia):
    return {
        r["clave"]: {"poder": poder, "legitimidad": legitimidad, "urgencia": urgencia, "frecuencia": frecuencia}
        for r in ins.ramas_de_tipo(tipo)
    }


def _encuesta(actor_id, tipo="entidad_publica", valores=(3, 3, 2, 2), **cambios):
    datos = {
        "tipo_persona": "natural",
        "nombre": "Ana Pérez",
        "sexo": "mujer",
        "email": "ana.perez@correo.co",
        "cargo_actual": "Profesional especializado",
        "situacion_laboral": "profesional",
        "organizacion": "Ministerio TIC",
        "rango_edad": "31_35",
        "distancia_jerarquica": 3,
        "anos_organizacion": 6,
        "anos_cargo": 2,
        "estudios": [{"nivel": "pregrado", "titulo": "Ingeniería Industrial", "institucion": "Universidad Nacional"}],
        "cargos": [{"cargo": "Profesional especializado", "organizacion": "Ministerio TIC", "anos": 2, "actual": True}],
        "perfil_cargo": {"responsabilidades": {"dinero": 1, "personas": 2}},
        "liderazgo": {"1": "A", "2": "A", "3": "C"},
        "evaluaciones": [{"actor_id": actor_id, "ramas": _ramas(tipo, *valores)}],
        "consentimiento": True,
    }
    datos.update(cambios)
    return datos


def test_el_instrumento_trae_actores_y_ramas_por_tipo(api):
    r = api.get("/api/v1/encuestas/instrumento").json()
    assert len(r["situaciones_liderazgo"]) == 12
    assert {a["nombre"] for a in r["actores"]} == {"Presidencia de la República", "Universidad Nacional"}
    assert len(r["ramas_por_tipo"]["universidad"]) == 11
    # La clave de estilos no se envía al formulario para no sesgar las respuestas.
    assert "estilos" not in r["situaciones_liderazgo"][0]


def test_el_usuario_guarda_su_encuesta_y_no_puede_editarla_antes_de_24_horas(api):
    r = api.post("/api/v1/encuestas", json=_encuesta(api.ids["presidencia"]))
    assert r.status_code == 201, r.text
    eid = r.json()["id"]
    assert r.json()["notificacion"] == "sin_configurar"

    mias = api.get("/api/v1/encuestas/mias").json()["items"]
    assert len(mias) == 1 and mias[0]["nombre"] == "Ana Pérez" and mias[0]["editable"] is False
    assert mias[0]["perfil_liderazgo"]["principal"] == "E1"

    bloqueada = api.put(f"/api/v1/encuestas/{eid}", json=_encuesta(api.ids["presidencia"]))
    assert bloqueada.status_code == 423

    # Pasadas 24 horas ya se puede editar.
    s = api.sesion()
    e = s.get(EncuestaStakeholder, eid)
    e.creado_en = datetime.now(timezone.utc) - timedelta(hours=25)
    s.commit()
    s.close()
    editada = api.put(f"/api/v1/encuestas/{eid}", json=_encuesta(api.ids["presidencia"], valores=(1, 1, 1, 1)))
    assert editada.status_code == 200, editada.text
    assert api.get(f"/api/v1/encuestas/{eid}").json()["editable"] is False


def test_valida_ramas_completas_y_consentimiento(api):
    incompleta = _encuesta(api.ids["presidencia"])
    incompleta["evaluaciones"][0]["ramas"].popitem()
    assert api.post("/api/v1/encuestas", json=incompleta).status_code == 422
    assert api.post("/api/v1/encuestas", json=_encuesta(api.ids["presidencia"], consentimiento=False)).status_code == 422
    fuera = _encuesta(api.ids["presidencia"], valores=(4, 3, 2, 1))
    assert api.post("/api/v1/encuestas", json=fuera).status_code == 422


def test_resultados_promedian_y_son_anonimos(api):
    api.post("/api/v1/encuestas", json=_encuesta(api.ids["presidencia"], valores=(3, 3, 3, 3)))
    api.como(LUIS)
    api.post("/api/v1/encuestas", json=_encuesta(api.ids["presidencia"], valores=(1, 2, 1, 0), nombre="Luis Gómez",
                                                  email="luis@correo.co", sexo="hombre"))
    r = api.get("/api/v1/encuestas/resultados").json()
    texto = str(r)
    assert "Ana Pérez" not in texto and "luis@correo.co" not in texto
    actor = r["actores"][0]
    assert actor["evaluaciones"] == 2
    assert actor["promedios"] == {"poder": 2.0, "legitimidad": 2.5, "urgencia": 2.0, "frecuencia": 1.5}
    assert actor["clasificacion"]["identificacion"] == "Definitivo"
    # Con menos de tres encuestas no se muestra la demografía.
    assert r["resumen"]["encuestas"] == 2 and r["resumen"]["demografia"] is None

    detalle = api.get(f"/api/v1/encuestas/resultados/{api.ids['presidencia']}").json()
    assert len(detalle["ramas"]) == len(ins.ramas_de_tipo("entidad_publica"))
    assert detalle["ramas"][0]["promedios"]["legitimidad"] == 2.5


def test_solo_el_admin_ve_los_datos_personales_y_cada_quien_sus_encuestas(api):
    eid = api.post("/api/v1/encuestas", json=_encuesta(api.ids["presidencia"])).json()["id"]
    assert api.get("/api/v1/encuestas/admin/respuestas").status_code == 403
    api.como(LUIS)
    assert api.get(f"/api/v1/encuestas/{eid}").status_code == 403
    assert api.get("/api/v1/encuestas/mias").json()["items"] == []
    api.como(ADMIN)
    todas = api.get("/api/v1/encuestas/admin/respuestas").json()
    assert todas["total"] == 1 and todas["items"][0]["email"] == "ana.perez@correo.co"


def test_se_pueden_evaluar_varios_actores_en_una_encuesta(api):
    datos = _encuesta(api.ids["presidencia"])
    datos["evaluaciones"].append({"actor_id": api.ids["unal"], "ramas": _ramas("universidad", 2, 2, 1, 1)})
    assert api.post("/api/v1/encuestas", json=datos).status_code == 201
    assert len(api.get("/api/v1/encuestas/resultados").json()["actores"]) == 2


def test_la_clave_de_liderazgo_asigna_un_estilo_distinto_a_cada_alternativa():
    for s in ins.SITUACIONES_LIDERAZGO:
        assert sorted(s["estilos"].values()) == ["E1", "E2", "E3", "E4"], s["numero"]


def test_solo_quien_respondio_o_el_admin_puede_borrar_la_encuesta(api):
    eid = api.post("/api/v1/encuestas", json=_encuesta(api.ids["presidencia"])).json()["id"]
    api.como(LUIS)
    assert api.delete(f"/api/v1/encuestas/{eid}").status_code == 403
    api.como(ANA)
    assert api.delete(f"/api/v1/encuestas/{eid}").status_code == 204
    assert api.get("/api/v1/encuestas/mias").json()["items"] == []
    s = api.sesion()
    assert s.query(EncuestaActor).count() == 0  # sus evaluaciones también se borran
    s.close()
