"""Pruebas de lo que el analisis con IA guarda: historial, entrenamientos, seguimiento y voz."""

import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.api.v1.endpoints import ai_analysis
from app.database import Base, get_db
from app.main import app
from app.models.entity import Entity
from app.models.ia import HistorialRed
from app.models.sector import Sector
from app.models.service import Service
from app.security import create_access_token
from app.services import ia_registro

ADMIN = {"Authorization": "Bearer " + create_access_token("admin@prueba.co", "admin", "Admin")}
LECTOR = {"Authorization": "Bearer " + create_access_token("lector@prueba.co", "viewer", "Lector")}


@pytest.fixture()
def cliente():
    motor = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(motor)
    Sesion = sessionmaker(bind=motor)
    db = Sesion()
    for s in (1, 2, 3):
        db.add(Sector(id=s, name=f"Sector {s}", code=f"S{s}"))
    for i in range(1, 41):
        conectada = i <= 24
        db.add(Entity(id=i, name=f"Entidad {i:02d}", sector_id=1 + i % 3, is_active=True,
                      xroad_status="connected" if conectada else "pending", department="Bogotá"))
        for n in range((2 + i % 2) if conectada else i % 2):
            db.add(Service(entity_id=i, name=f"Servicio {i}-{n}", code=f"C{i}-{n}", status="active", protocol="REST"))
    db.commit()
    db.close()

    def _db():
        sesion = Sesion()
        try:
            yield sesion
        finally:
            sesion.close()

    app.dependency_overrides[get_db] = _db
    yield TestClient(app), Sesion
    app.dependency_overrides.clear()


def test_el_panorama_guarda_la_foto_del_mes_y_el_entrenamiento_una_sola_vez(cliente):
    api, Sesion = cliente
    primero = api.get("/api/v1/ai/panorama", headers=LECTOR).json()
    segundo = api.get("/api/v1/ai/panorama", headers=LECTOR).json()
    assert len(primero["historial"]) == 1 and primero["historial"][0]["conectadas"] == 24
    assert primero["calidad"]["promedio"] is not None
    assert len(segundo["entrenamientos"]) == 1 and segundo["entrenamientos"][0]["lanzado_por"] == "Automático"
    db = Sesion()
    assert db.query(HistorialRed).count() == 1
    db.close()


def test_reentrenar_queda_anotado_con_quien_lo_lanzo(cliente):
    api, _ = cliente
    assert api.post("/api/v1/ai/train", json={"force_retrain": True}, headers=LECTOR).status_code == 403
    respuesta = api.post("/api/v1/ai/train", json={"force_retrain": True}, headers=ADMIN)
    assert respuesta.status_code == 200 and respuesta.json()["modelo"]["entrenado"]
    registro = api.get("/api/v1/ai/panorama", headers=ADMIN).json()["entrenamientos"]
    assert registro[0]["lanzado_por"] == "Admin" and registro[0]["motivo"] == "manual"


def test_alerta_si_la_exactitud_cae(cliente):
    _, Sesion = cliente
    db = Sesion()
    ia_registro.registrar_entrenamiento(db, {"firma": "a", "entrenado": True, "exactitud": 85.0}, "Admin")
    ia_registro.registrar_entrenamiento(db, {"firma": "b", "entrenado": True, "exactitud": 70.0}, "Admin")
    assert "bajó de 85.0 % a 70.0 %" in ia_registro.entrenamientos(db)["alerta"]
    ia_registro.registrar_entrenamiento(db, {"firma": "c", "entrenado": True, "exactitud": 69.0}, "Admin")
    assert ia_registro.entrenamientos(db)["alerta"] is None
    db.close()


def test_solo_el_administrador_marca_el_seguimiento(cliente):
    api, _ = cliente
    ruta = "/api/v1/ai/entidad/40/acciones/liderazgo"
    assert api.put(ruta, json={"estado": "en_curso"}, headers=LECTOR).status_code == 403
    assert api.put(ruta, json={"estado": "inventado"}, headers=ADMIN).status_code == 422
    assert api.put("/api/v1/ai/entidad/40/acciones/no_existe", json={"estado": "cumplida"}, headers=ADMIN).status_code == 404
    hecho = api.put(ruta, json={"estado": "en_curso", "nota": "Se nombró al responsable"}, headers=ADMIN)
    assert hecho.status_code == 200 and hecho.json()["actualizado_por"] == "Admin"
    perfil = api.get("/api/v1/ai/entidad/40", headers=LECTOR).json()
    accion = next(a for a in perfil["acciones"] if a["clave"] == "liderazgo")
    assert accion["seguimiento"]["estado"] == "en_curso" and accion["seguimiento"]["nota"] == "Se nombró al responsable"
    assert api.get("/api/v1/ai/panorama", headers=LECTOR).json()["seguimiento"]["en_curso"] == 1


def test_la_voz_se_verifica_y_se_guarda(cliente, monkeypatch):
    api, _ = cliente
    llamadas = []

    def modelo(texto):
        def _llamar(plataforma, mensajes, **_):
            llamadas.append(mensajes)
            return {"message": {"content": texto}, "model": "prueba"}
        return _llamar

    monkeypatch.setattr(ai_analysis, "chat_completion", modelo("Soy una entidad y llegaré al 99 % en 2031."))
    malo = api.post("/api/v1/ai/entidad/40/voz", headers=LECTOR).json()
    assert malo["fuente"] == "datos" and "2031" in malo["aviso"] and malo["texto"].startswith("Soy Entidad 40")

    monkeypatch.setattr(ai_analysis, "chat_completion", modelo("Soy Entidad 40 y estoy en proceso de vinculación."))
    bueno = api.post("/api/v1/ai/entidad/40/voz", headers=LECTOR).json()
    assert bueno["fuente"] == "modelo de lenguaje" and bueno["guardado"] is False
    antes = len(llamadas)
    otra_vez = api.post("/api/v1/ai/entidad/40/voz", headers=LECTOR).json()
    assert otra_vez["guardado"] is True and len(llamadas) == antes
    # Lo enviado no lleva personas ni contactos.
    assert "cio_" not in llamadas[-1][1]["content"].lower() and "@" not in llamadas[-1][1]["content"]

    def caido(*_, **__):
        raise RuntimeError("sin clave")

    monkeypatch.setattr(ai_analysis, "chat_completion", caido)
    assert api.post("/api/v1/ai/entidad/39/voz", headers=LECTOR).json()["fuente"] == "datos"
