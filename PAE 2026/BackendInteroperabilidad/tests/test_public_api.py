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
from app.models.entity import Entity
from app.models.sector import Sector
from app.models.service import Service


@pytest.fixture()
def cliente():
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    Base.metadata.create_all(bind=engine)
    Sesion = sessionmaker(bind=engine)
    db = Sesion()
    sector = Sector(name="Salud", code="SAL")
    db.add(sector)
    db.flush()
    entidad = Entity(
        name="Ministerio de Salud", acronym="MINSALUD", nit="900000001",
        sector_id=sector.id, department="Bogota", xroad_status="connected",
        email="contacto@minsalud.gov.co", phone="6011234567",
        cio_name="Ana Gomez", cio_email="ana.gomez@minsalud.gov.co", cio_phone="3001112233",
        notes="nota interna",
    )
    db.add(entidad)
    db.flush()
    db.add(Service(
        entity_id=entidad.id, name="Consulta afiliados", code="SAL-001",
        protocol="X-Road", status="active", endpoint_url="http://interno.local/api",
    ))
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


def test_rutas_publicas_sin_login(cliente):
    for ruta in ("entities", "entities/1", "sectors", "services", "kpis"):
        r = cliente.get(f"/api/v1/public/{ruta}")
        assert r.status_code == 200, ruta
    r = cliente.get("/api/v1/public/entities")
    assert r.json()["total"] == 1
    assert r.headers.get("access-control-allow-origin") == "*"


def test_no_expone_datos_personales_ni_urls_internas(cliente):
    texto = cliente.get("/api/v1/public/entities").text + cliente.get("/api/v1/public/services").text
    for sensible in ("Ana Gomez", "ana.gomez@minsalud.gov.co", "3001112233",
                     "contacto@minsalud.gov.co", "6011234567", "nota interna",
                     "interno.local"):
        assert sensible not in texto
    assert "Ministerio de Salud" in texto


def test_entidad_inexistente(cliente):
    assert cliente.get("/api/v1/public/entities/9999").status_code == 404


def test_rutas_privadas_siguen_protegidas(cliente):
    assert cliente.get("/api/v1/entities/").status_code in (401, 403)
