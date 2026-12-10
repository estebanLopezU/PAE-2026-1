"""Pruebas del tablero inteligente, el historial y la participación ciudadana."""

import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.api.v1.endpoints import public as publico
from app.config import get_settings
from app.database import Base, get_db
from app.main import app
from app.models import Actor, ActorVariables, Compromiso, EvaluacionCiudadana, HistorialValoracion, Relacionamiento
from app.security import get_current_user
from app.services.inteligencia import sembrar_historial

ADMIN = {"email": "admin@prueba.co", "role": "admin", "name": "Admin"}
LECTOR = {"email": "lector@prueba.co", "role": "viewer", "name": "Lector"}
AHORA = datetime.now(timezone.utc)


@pytest.fixture()
def api():
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(bind=engine)
    Sesion = sessionmaker(bind=engine)
    db = Sesion()
    veeduria = Actor(nombre="Veeduria", tipo="veeduria", departamento="Antioquia")
    medios = Actor(nombre="Medios", tipo="medios", departamento="Bogotá D.C.")
    entidad = Actor(nombre="Alcaldia Demo", tipo="entidad_publica", fuente="interoperabilidad", departamento="ANTIOQUIA")
    db.add_all([veeduria, medios, entidad])
    db.flush()
    db.add_all([
        ActorVariables(actor_id=veeduria.id, poder=90, legitimidad=90, urgencia=80, influencia=80, interes=80,
                       riesgo_conflicto=85, posicion=60, historial_participacion=60, evaluado_en=AHORA - timedelta(days=10)),
        ActorVariables(actor_id=medios.id, poder=55, legitimidad=30, urgencia=10, influencia=85, interes=50,
                       riesgo_conflicto=20, posicion=50, historial_participacion=50, evaluado_en=AHORA - timedelta(days=200)),
        ActorVariables(actor_id=entidad.id),
        Compromiso(actor_id=medios.id, titulo="Rueda de prensa", estado="pendiente",
                   fecha_vencimiento=AHORA - timedelta(days=4)),
        Compromiso(actor_id=medios.id, titulo="Boletin mensual", estado="en_progreso",
                   fecha_vencimiento=AHORA + timedelta(days=3)),
        Relacionamiento(actor_id=medios.id, tipo="reunion", fecha=AHORA - timedelta(days=2)),
        Relacionamiento(actor_id=medios.id, tipo="consulta", fecha=AHORA - timedelta(days=40)),
    ])
    db.commit()
    assert sembrar_historial(db) == 2
    db.commit()
    ids = {"veeduria": veeduria.id, "medios": medios.id, "entidad": entidad.id}
    db.close()

    def _db():
        s = Sesion()
        try:
            yield s
        finally:
            s.close()

    usuario = {"actual": ADMIN}
    app.dependency_overrides[get_db] = _db
    app.dependency_overrides[get_current_user] = lambda: usuario["actual"]
    cliente = TestClient(app)
    cliente.ids = ids
    cliente.sesion = Sesion
    cliente.como = lambda u: usuario.__setitem__("actual", u)
    publico._envios.clear()
    yield cliente
    app.dependency_overrides.clear()


@pytest.fixture()
def piloto():
    ajustes = get_settings()
    antes = ajustes.CIUDADANIA_PILOTO_ACTIVO
    ajustes.CIUDADANIA_PILOTO_ACTIVO = True
    yield
    ajustes.CIUDADANIA_PILOTO_ACTIVO = antes


def test_la_bandeja_ordena_por_gravedad_y_no_inventa_valoraciones(api):
    api.como(LECTOR)
    r = api.get("/api/v1/dashboard/inteligencia")
    assert r.status_code == 200
    acciones = r.json()["acciones"]
    ids = [a["id"] for a in acciones]
    assert acciones[0]["nivel"] == "critical" and acciones[0]["actor_nombre"] == "Medios"
    assert any(i.startswith("vence-") for i in ids)
    # Sin compromiso y sin contacto: un solo aviso que nombra las dos cosas.
    assert f"sin-compromiso-{api.ids['veeduria']}" in ids
    assert f"sin-contacto-{api.ids['veeduria']}" not in ids
    combinado = next(a for a in acciones if a["id"] == f"sin-compromiso-{api.ids['veeduria']}")
    assert "ni interacciones" in combinado["titulo"]
    # El botón lleva a crear el compromiso con ese actor ya elegido.
    assert combinado["ruta"] == f"/compromisos?actor={api.ids['veeduria']}&nuevo=1"
    assert combinado["crea"] is True and combinado["boton"] == "Crear compromiso"
    assert f"valoracion-{api.ids['medios']}" in ids
    assert acciones[-1]["id"] == "piloto" and "1 entidad espera" in acciones[-1]["titulo"]
    assert not any(a["actor_id"] == api.ids["entidad"] for a in acciones)


def test_el_semaforo_solo_puntua_actores_valorados(api):
    riesgo = api.get("/api/v1/dashboard/inteligencia").json()["riesgo"]
    nombres = [r["nombre"] for r in riesgo["items"]]
    assert nombres[0] == "Veeduria" and "Alcaldia Demo" not in nombres
    assert riesgo["items"][0]["semaforo"] == "rojo"
    assert riesgo["items"][0]["factores"]["dias_sin_contacto"] is None
    assert sum(riesgo["conteo"].values()) == 2


def test_tendencias_territorio_resumen_y_anomalias(api):
    d = api.get("/api/v1/dashboard/inteligencia").json()
    inter = d["tendencias"]["interacciones"]
    assert inter["actual"] == 1 and inter["previo"] == 1 and inter["variacion"] == 0
    assert len(inter["serie"]) == 12 and sum(inter["serie"]) == 2
    deps = {x["clave"]: x for x in d["departamentos"]}
    assert deps["antioquia"]["total"] == 2 and deps["bogota"]["total"] == 1
    assert any("interacción" in f for f in d["resumen"])
    assert any(a["tipo"] == "riesgo_sin_contacto" and a["nombre"] == "Veeduria" for a in d["anomalias"])


def test_valorar_deja_foto_en_el_historial_y_detecta_cambios_bruscos(api):
    r = api.put(f"/api/v1/actors/{api.ids['medios']}/variables", json={"poder": 90, "legitimidad": 90, "urgencia": 90})
    assert r.status_code == 200
    fotos = api.get("/api/v1/dashboard/linea-tiempo").json()["fotos"]
    de_medios = [f for f in fotos if f["actor_id"] == api.ids["medios"]]
    assert len(de_medios) == 2 and de_medios[-1]["grupo"] == "definitivo"
    assert set(de_medios[-1]["presentes"]) == {"poder", "legitimidad", "urgencia"}
    anomalias = api.get("/api/v1/dashboard/inteligencia").json()["anomalias"]
    assert any(a["tipo"] == "cambio_brusco" and a["nombre"] == "Medios" for a in anomalias)


def test_el_historial_del_actor_mezcla_valoraciones_interacciones_y_compromisos(api):
    r = api.get(f"/api/v1/actors/{api.ids['medios']}/historial")
    assert r.status_code == 200
    tipos = {e["tipo"] for e in r.json()["eventos"]}
    assert tipos == {"valoracion", "interaccion", "compromiso"}
    assert api.get("/api/v1/actors/99999/historial").status_code == 404


def test_sembrar_historial_no_duplica(api):
    s = api.sesion()
    try:
        assert sembrar_historial(s) == 0
        assert s.query(HistorialValoracion).count() == 2
    finally:
        s.close()


def test_la_participacion_esta_cerrada_mientras_no_haya_piloto(api):
    estado = api.get("/api/v1/public/participacion").json()
    assert estado["piloto_activo"] is False and estado["entidades"] == []
    r = api.post("/api/v1/public/evaluaciones", json={"actor_id": api.ids["entidad"], "calificacion": 4})
    assert r.status_code == 403


def test_evaluacion_ciudadana_anonima_y_validada(api, piloto):
    estado = api.get("/api/v1/public/participacion").json()
    assert [e["nombre"] for e in estado["entidades"]] == ["Alcaldia Demo"]
    ok = api.post("/api/v1/public/evaluaciones", json={"actor_id": api.ids["entidad"], "calificacion": 5, "aspecto": "atencion", "comentario": "  Buen trato  "})
    assert ok.status_code == 201
    assert api.post("/api/v1/public/evaluaciones", json={"actor_id": api.ids["entidad"], "calificacion": 6}).status_code == 422
    assert api.post("/api/v1/public/evaluaciones", json={"actor_id": api.ids["entidad"], "calificacion": 3, "aspecto": "otro"}).status_code == 422
    assert api.post("/api/v1/public/evaluaciones", json={"actor_id": api.ids["veeduria"], "calificacion": 3}).status_code == 404
    s = api.sesion()
    try:
        e = s.query(EvaluacionCiudadana).one()
        assert e.comentario == "Buen trato"
        assert not hasattr(e, "ip") and not hasattr(e, "email")
    finally:
        s.close()


def test_limite_de_envios_seguidos(api, piloto):
    cuerpo = {"actor_id": api.ids["entidad"], "calificacion": 4}
    codigos = [api.post("/api/v1/public/evaluaciones", json=cuerpo).status_code for _ in range(6)]
    assert codigos[:5] == [201] * 5 and codigos[5] == 429


def test_la_brecha_ciudadana_respeta_la_muestra_minima(api, piloto):
    s = api.sesion()
    try:
        s.add_all([EvaluacionCiudadana(actor_id=api.ids["medios"], calificacion=n) for n in (5, 5)])
        s.commit()
    finally:
        s.close()
    voz = api.get("/api/v1/dashboard/inteligencia").json()["voz_ciudadana"]
    assert voz["total_evaluaciones"] == 2 and voz["brechas"] == []
    s = api.sesion()
    try:
        s.add(EvaluacionCiudadana(actor_id=api.ids["medios"], calificacion=5))
        s.commit()
    finally:
        s.close()
    brecha = api.get("/api/v1/dashboard/inteligencia").json()["voz_ciudadana"]["brechas"][0]
    assert brecha["nombre"] == "Medios" and brecha["ciudadana"] == 100.0
    assert brecha["institucional"] is not None and brecha["brecha"] == round(100.0 - brecha["institucional"], 1)
