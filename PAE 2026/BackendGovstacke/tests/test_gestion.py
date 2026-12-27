"""Pruebas de la gestion diaria: alertas, compromisos, relacionamientos,
protocolo por actor y reportes."""

import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.database import Base, get_db
from app.main import app
from app.models import Actor, ActorVariables
from app.security import get_current_user

ADMIN = {"email": "admin@prueba.co", "role": "admin", "name": "Admin"}
LECTOR = {"email": "lector@prueba.co", "role": "viewer", "name": "Lector"}


@pytest.fixture()
def api():
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(bind=engine)
    Sesion = sessionmaker(bind=engine)
    db = Sesion()
    veeduria = Actor(nombre="Veeduria", tipo="veeduria")
    medios = Actor(nombre="Medios", tipo="medios")
    pendiente = Actor(nombre="Entidad sin valorar", tipo="entidad_publica")
    db.add_all([veeduria, medios, pendiente])
    db.flush()
    db.add_all([
        ActorVariables(actor_id=veeduria.id, poder=90, legitimidad=90, urgencia=80, influencia=80,
                       interes=80, riesgo_conflicto=75, posicion=60, historial_participacion=60),
        ActorVariables(actor_id=medios.id, poder=55, legitimidad=30, urgencia=55, influencia=85,
                       interes=50, riesgo_conflicto=20, posicion=50, historial_participacion=50),
        ActorVariables(actor_id=pendiente.id),
    ])
    db.commit()
    ids = {"veeduria": veeduria.id, "medios": medios.id, "pendiente": pendiente.id}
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
    cliente.como = lambda u: usuario.__setitem__("actual", u)
    yield cliente
    app.dependency_overrides.clear()


def test_las_alertas_se_generan_sin_repetirse_y_saltan_a_los_no_valorados(api):
    r = api.post("/api/v1/alertas/evaluar").json()
    assert r["actores_revisados"] == 3 and r["sin_valorar"] == 1
    assert r["alertas_creadas"] > 0
    alertas = api.get("/api/v1/alertas").json()["items"]
    assert not [a for a in alertas if a["actor_id"] == api.ids["pendiente"]]
    assert any(a["nivel"] == "critical" and a["actor_nombre"] == "Veeduria" for a in alertas)
    assert api.post("/api/v1/alertas/evaluar").json()["alertas_creadas"] == 0


def test_guardar_una_valoracion_genera_sus_alertas(api):
    r = api.put(f"/api/v1/actors/{api.ids['medios']}/variables", json={"riesgo_conflicto": 80})
    assert r.status_code == 200
    alertas = api.get("/api/v1/alertas").json()["items"]
    assert any(a["tipo"] == "riesgo_conflicto" and a["actor_id"] == api.ids["medios"] for a in alertas)


def test_el_lector_no_modifica_alertas(api):
    api.post("/api/v1/alertas/evaluar")
    alerta = api.get("/api/v1/alertas").json()["items"][0]
    api.como(LECTOR)
    assert api.get("/api/v1/alertas").status_code == 200
    assert api.patch(f"/api/v1/alertas/{alerta['id']}", json={"leida": True}).status_code == 403
    assert api.post("/api/v1/alertas/marcar-todas").status_code == 403
    assert api.post("/api/v1/alertas/evaluar").status_code == 403


def test_compromiso_guarda_la_fecha_limite_y_cambia_de_estado(api):
    ayer = (datetime.now(timezone.utc) - timedelta(days=1)).isoformat()
    r = api.post("/api/v1/compromisos", json={
        "actor_id": api.ids["veeduria"], "titulo": "Entregar informe", "fecha_vencimiento": ayer, "prioridad": "alta",
    })
    assert r.status_code == 201
    c = r.json()
    assert c["fecha_vencimiento"] and c["creado_por"] == ADMIN["email"]

    api.post("/api/v1/alertas/evaluar")
    vencidas = [a for a in api.get("/api/v1/alertas", params={"leida": False}).json()["items"] if a["tipo"] == "vencimiento"]
    assert len(vencidas) == 1

    # El nombre antiguo del estado se sigue aceptando.
    assert api.put(f"/api/v1/compromisos/{c['id']}", json={"estado": "en_proceso"}).json()["estado"] == "en_progreso"
    assert api.put(f"/api/v1/compromisos/{c['id']}", json={"estado": "inventado"}).status_code == 422
    assert api.put(f"/api/v1/compromisos/{c['id']}", json={"estado": "cumplido"}).json()["estado"] == "cumplido"
    abiertas = [a for a in api.get("/api/v1/alertas", params={"leida": False}).json()["items"] if a["tipo"] == "vencimiento"]
    assert abiertas == []


def test_relacionamiento_se_registra_con_tipo_y_resultado(api):
    r = api.post("/api/v1/relacionamientos", json={
        "actor_id": api.ids["veeduria"], "tipo": "reunion", "descripcion": "Mesa de seguimiento", "resultado": "Acuerdo de entrega",
    })
    assert r.status_code == 201
    assert r.json()["registrado_por"] == ADMIN["email"] and r.json()["fecha"]
    assert api.post("/api/v1/relacionamientos", json={"actor_id": api.ids["veeduria"], "tipo": "telepatia"}).status_code == 422
    api.como(LECTOR)
    assert api.post("/api/v1/relacionamientos", json={"actor_id": api.ids["veeduria"], "tipo": "reunion"}).status_code == 403


def test_protocolo_por_actor_resuelve_el_tipo_y_respeta_al_no_valorado(api):
    # 'medios' usa el protocolo 'medio_comunicacion': antes respondia 400.
    r = api.get(f"/api/v1/protocolo/actor/{api.ids['medios']}")
    assert r.status_code == 200 and r.json()["nombre"] == "Medios de comunicación"

    alto = api.get(f"/api/v1/protocolo/actor/{api.ids['veeduria']}").json()
    assert alto["prioridad_gestion"] == "CRÍTICA"
    assert any("prioridad ALTA" in a for a in alto["ajustes_dinamicos"])

    sin = api.get(f"/api/v1/protocolo/actor/{api.ids['pendiente']}").json()
    assert sin["sin_valorar"] is True and sin["prioridad_gestion"] == "SIN VALORAR"
    assert not any("contraria" in a for a in sin["ajustes_dinamicos"])


def test_el_reporte_no_aplica_reglas_a_los_no_valorados(api):
    d = api.get("/api/v1/reportes/ejecutivo").json()
    assert d["resumen"]["total_actores"] == 3
    assert d["resumen"]["actores_valorados"] == 2
    assert d["resumen"]["pendientes_evaluacion"] == 1
    titulos = " | ".join(r["titulo"] for r in d["recomendaciones"])
    assert "prioridad ALTA" in titulos
    assert "Valorar 1 actor(es)" in titulos
    for r in d["recomendaciones"]:
        if "Valorar" not in r["titulo"]:
            assert "Entidad sin valorar" not in r["actores"]


# ---------------- Alertas por cambio entre valoraciones ----------------

def _titulos(api, actor):
    return [a["titulo"] for a in api.get("/api/v1/alertas").json()["items"] if a["actor_id"] == api.ids[actor]]


def test_avisa_cuando_la_posicion_empeora_o_mejora(api):
    api.put(f"/api/v1/actors/{api.ids['medios']}/variables", json={"posicion": 25})
    assert "Su posición empeoró: de 50 a 25" in _titulos(api, "medios")
    alerta = next(a for a in api.get("/api/v1/alertas").json()["items"] if a["titulo"].startswith("Su posición empeoró"))
    assert alerta["nivel"] == "critical"  # quedó en zona contraria (30 o menos)
    api.put(f"/api/v1/actors/{api.ids['medios']}/variables", json={"posicion": 70})
    assert "Su posición mejoró: de 25 a 70" in _titulos(api, "medios")


def test_avisa_cuando_el_riesgo_sube_y_cuando_cambia_la_clasificacion(api):
    api.put(f"/api/v1/actors/{api.ids['medios']}/variables", json={"riesgo_conflicto": 60})
    assert "Riesgo de conflicto en aumento: de 20 a 60" in _titulos(api, "medios")
    api.put(f"/api/v1/actors/{api.ids['veeduria']}/variables", json={"urgencia": 10})
    assert "Cambió de definitivo a expectante" in _titulos(api, "veeduria")


def test_no_avisa_por_ajustes_pequenos_ni_en_la_primera_valoracion(api):
    api.put(f"/api/v1/actors/{api.ids['medios']}/variables", json={"posicion": 40, "riesgo_conflicto": 30})
    assert not [t for t in _titulos(api, "medios") if "empeoró" in t or "aumento" in t]
    # El actor sin percepción no tiene valoración anterior con qué comparar.
    api.put(f"/api/v1/actors/{api.ids['pendiente']}/variables",
            json={"poder": 80, "legitimidad": 80, "urgencia": 80, "posicion": 10})
    assert not [t for t in _titulos(api, "pendiente") if t.startswith(("Su posición", "Cambió de"))]


def test_el_historial_guarda_posicion_y_riesgo(api):
    api.put(f"/api/v1/actors/{api.ids['medios']}/variables", json={"posicion": 25})
    eventos = api.get(f"/api/v1/actors/{api.ids['medios']}/historial").json()["eventos"]
    assert any("Posición 25 · Riesgo 20" in e["detalle"] for e in eventos if e["tipo"] == "valoracion")
