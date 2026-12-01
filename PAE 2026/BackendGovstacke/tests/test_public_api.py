"""Pruebas de la API publica: accesible sin login y sin datos personales."""

import sys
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


@pytest.fixture()
def cliente():
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    Base.metadata.create_all(bind=engine)
    Sesion = sessionmaker(bind=engine)
    db = Sesion()
    org = Actor(
        nombre="Universidad Publica Local", tipo="universidad", institucion="UPL",
        email="rector@upl.edu.co", telefono="3001234567", cargo="Rector",
        notas="nota interna",
    )
    persona = Actor(
        nombre="Juan Perez", tipo="ciudadania", institucion="JAC Barrio Centro",
        email="juan@correo.com", telefono="3109876543",
    )
    db.add_all([org, persona])
    db.flush()
    db.add_all([
        ActorVariables(actor_id=org.id, poder=80, legitimidad=70, urgencia=60, riesgo_conflicto=90),
        ActorVariables(actor_id=persona.id, poder=20, legitimidad=40, urgencia=10),
    ])
    db.commit()
    db.close()

    def _db():
        s = Sesion()
        try:
            yield s
        finally:
            s.close()

    app.dependency_overrides[get_db] = _db
    yield TestClient(app)
    app.dependency_overrides.clear()


def test_actores_publicos_sin_login(cliente):
    r = cliente.get("/api/v1/public/actors")
    assert r.status_code == 200
    datos = r.json()
    assert datos["total"] == 2
    assert r.headers.get("access-control-allow-origin") == "*"


def test_no_expone_datos_personales(cliente):
    texto = cliente.get("/api/v1/public/actors").text
    for sensible in ("rector@upl.edu.co", "3001234567", "Rector", "nota interna",
                     "Juan Perez", "juan@correo.com", "3109876543", "riesgo_conflicto"):
        assert sensible not in texto
    items = {a["tipo"]: a for a in cliente.get("/api/v1/public/actors").json()["items"]}
    assert items["universidad"]["nombre"] == "Universidad Publica Local"
    assert items["ciudadania"]["nombre"].endswith("(reservado)")
    assert items["ciudadania"]["institucion"] is None


def test_resumen_y_tipos(cliente):
    r = cliente.get("/api/v1/public/resumen")
    assert r.status_code == 200
    assert r.json()["total_actores"] == 2
    assert cliente.get("/api/v1/public/tipos").status_code == 200


def test_actor_inexistente(cliente):
    assert cliente.get("/api/v1/public/actors/9999").status_code == 404


def test_rutas_privadas_siguen_protegidas(cliente):
    assert cliente.get("/api/v1/actors").status_code in (401, 403)
