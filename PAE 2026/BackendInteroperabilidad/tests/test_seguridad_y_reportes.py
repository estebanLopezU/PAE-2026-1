"""Pruebas de autenticacion, cabeceras de seguridad, endpoints protegidos y reportes."""

import io
import sys
from datetime import datetime
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from openpyxl import load_workbook
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app import main as app_main
from app.config import get_settings
from app.database import Base, get_db
from app.main import app
from app.models.entity import Entity
from app.models.maturity import MaturityAssessment
from app.models.sector import Sector
from app.models.service import Service
from app.security import create_access_token

XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"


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
    activa = Entity(name="Ministerio de Salud", nit="900000001", sector_id=sector.id,
                    xroad_status="connected")
    sin_evaluar = Entity(name="Hospital Central", nit="900000002", sector_id=sector.id,
                         xroad_status="pending")
    inactiva = Entity(name="Entidad Liquidada", nit="900000003", sector_id=sector.id,
                      is_active=False)
    db.add_all([activa, sin_evaluar, inactiva])
    db.flush()
    db.add_all([
        Service(entity_id=activa.id, name="Consulta afiliados", code="SAL-001", status="active"),
        Service(entity_id=activa.id, name="Validacion", code="SAL-002", status="active"),
        Service(entity_id=activa.id, name="Servicio retirado", code="SAL-003", status="inactive"),
    ])
    # Dos evaluaciones de la misma entidad: el reporte debe usar la mas reciente.
    db.add_all([
        MaturityAssessment(entity_id=activa.id, overall_level=1, overall_score=20,
                           assessment_date=datetime(2025, 1, 10)),
        MaturityAssessment(entity_id=activa.id, overall_level=4, overall_score=90,
                           assessment_date=datetime(2026, 3, 15)),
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
    app_main._request_log.clear()
    yield TestClient(app)
    app.dependency_overrides.clear()
    app_main._request_log.clear()


@pytest.fixture()
def token():
    return {"Authorization": "Bearer " + create_access_token("admin@prueba.co", "admin", "Admin")}


# ---------------- Cabeceras de seguridad ----------------

def test_cabeceras_de_seguridad_en_la_api(cliente):
    r = cliente.get("/api/health")
    assert r.status_code == 200
    assert r.headers["x-content-type-options"] == "nosniff"
    assert r.headers["x-frame-options"] == "DENY"
    assert r.headers["referrer-policy"] == "no-referrer"
    assert "max-age=" in r.headers["strict-transport-security"]
    assert "default-src 'none'" in r.headers["content-security-policy"]


def test_swagger_queda_fuera_de_la_csp_estricta(cliente):
    r = cliente.get("/api/docs")
    assert r.status_code == 200
    assert "content-security-policy" not in r.headers
    assert r.headers["x-content-type-options"] == "nosniff"


# ---------------- Autenticacion ----------------

def test_login_rechaza_credenciales_invalidas(cliente):
    r = cliente.post("/api/v1/auth/login", json={"email": "nadie@prueba.co", "password": "mala"})
    assert r.status_code == 401


def test_login_refresh_y_me(cliente):
    cfg = get_settings()
    r = cliente.post("/api/v1/auth/login",
                     json={"email": cfg.ADMIN_EMAIL, "password": cfg.ADMIN_PASSWORD})
    assert r.status_code == 200
    datos = r.json()
    assert datos["user"]["role"] == "admin"

    yo = cliente.get("/api/v1/auth/me",
                     headers={"Authorization": f"Bearer {datos['access_token']}"})
    assert yo.status_code == 200

    nuevo = cliente.post("/api/v1/auth/refresh", json={"refresh_token": datos["refresh_token"]})
    assert nuevo.status_code == 200
    assert nuevo.json()["access_token"]


def test_token_invalido_es_rechazado(cliente):
    r = cliente.get("/api/v1/entities/", headers={"Authorization": "Bearer no-es-un-token"})
    assert r.status_code == 401


@pytest.mark.parametrize("ruta", [
    "/api/v1/entities/",
    "/api/v1/reports/summary",
    "/api/v1/reports/maturity/xlsx",
    "/api/v1/interop/dashboard/kpis",
    "/api/v1/interop/dashboard/by-sector",
    "/api/v1/interop/dashboard/by-xroad-status",
    "/api/v1/interop/dashboard/statistics",
    "/api/v1/interop/xroad/services",
    "/api/v1/interop/digital-citizen/services",
])
def test_rutas_privadas_exigen_token(cliente, ruta):
    assert cliente.get(ruta).status_code == 401


def test_limite_de_peticiones_responde_429(cliente):
    cfg = get_settings()
    original = cfg.RATE_LIMIT_PER_MINUTE
    cfg.RATE_LIMIT_PER_MINUTE = 2
    try:
        codigos = [cliente.get("/api/health").status_code for _ in range(4)]
    finally:
        cfg.RATE_LIMIT_PER_MINUTE = original
    assert codigos == [200, 200, 429, 429]


# ---------------- Reportes ----------------

def test_resumen_cuenta_lo_mismo_que_se_exporta(cliente, token):
    r = cliente.get("/api/v1/reports/summary", headers=token)
    assert r.status_code == 200
    # Entidades activas, servicios activos y todas las evaluaciones.
    assert r.json() == {"entities": 2, "services": 2, "assessments": 2}


def _libro(respuesta):
    assert respuesta.status_code == 200
    assert respuesta.headers["content-type"].startswith(XLSX)
    return load_workbook(io.BytesIO(respuesta.content))


def _filas_con(hoja, texto):
    return [fila for fila in hoja.iter_rows(values_only=True) if texto in fila]


def test_reporte_de_servicios_solo_trae_activos(cliente, token):
    libro = _libro(cliente.get("/api/v1/reports/services/xlsx", headers=token))
    hoja = libro["Servicios"]
    assert _filas_con(hoja, "Consulta afiliados")
    assert _filas_con(hoja, "Validacion")
    assert not _filas_con(hoja, "Servicio retirado")


def test_reporte_de_entidades_excluye_inactivas(cliente, token):
    libro = _libro(cliente.get("/api/v1/reports/entities/xlsx", headers=token))
    hoja = libro["MATRIZ COMPLETA"]
    assert _filas_con(hoja, "Ministerio de Salud")
    assert not _filas_con(hoja, "Entidad Liquidada")


def test_reporte_de_madurez_usa_la_ultima_evaluacion(cliente, token):
    libro = _libro(cliente.get("/api/v1/reports/maturity/xlsx", headers=token))

    # Hoja de detalle: aparecen las dos evaluaciones registradas.
    assert len(_filas_con(libro["Madurez"], "Ministerio de Salud")) == 2

    # Indice por entidad: toma la evaluacion mas reciente (90), no la antigua (20).
    indice = libro["Indice Entidades"]
    fila = _filas_con(indice, "Ministerio de Salud")[0]
    assert 90 in fila or 90.0 in fila
    assert 20 not in fila

    # Una entidad sin evaluaciones sigue apareciendo, con madurez 0.
    sin_evaluar = _filas_con(indice, "Hospital Central")[0]
    assert 0 in sin_evaluar or 0.0 in sin_evaluar
    assert not _filas_con(indice, "Entidad Liquidada")


def test_borrar_todos_los_servicios_exige_administrador(cliente, token):
    # Sin sesion y con rol de analista no se puede vaciar el catalogo de servicios.
    assert cliente.delete("/api/v1/services/purge-all").status_code == 401
    analista = {"Authorization": "Bearer " + create_access_token("analista@prueba.co", "analyst", "Analista")}
    assert cliente.delete("/api/v1/services/purge-all", headers=analista).status_code == 403
    assert cliente.get("/api/v1/services/", headers=token).json()["total"] == 3


# ---------------- Cifras del Dashboard y reportes salen de la base ----------------

def test_madurez_del_dashboard_usa_la_ultima_evaluacion(cliente, token):
    kpis = cliente.get("/api/v1/dashboard/kpis", headers=token).json()
    # 20 (2025) y 90 (2026) son de la misma entidad: cuenta solo la ultima.
    assert kpis["average_maturity_score"] == 90
    assert kpis["maturity_distribution"] == {"1": 0, "2": 0, "3": 0, "4": 1}


def test_madurez_del_dashboard_respeta_el_sector(cliente, token):
    kpis = cliente.get("/api/v1/dashboard/kpis?sector=Educacion", headers=token).json()
    assert kpis["total_entities"] == 0
    assert kpis["average_maturity_score"] == 0


def test_dashboard_interop_coincide_con_el_dashboard(cliente, token):
    real = cliente.get("/api/v1/dashboard/kpis", headers=token).json()
    interop = cliente.get("/api/v1/interop/dashboard/kpis", headers=token).json()["data"]
    assert interop == real
    assert interop["total_entities"] == 2  # la inactiva no cuenta
    stats = cliente.get("/api/v1/interop/dashboard/statistics", headers=token).json()["data"]
    assert stats["connected_entities"] == 1 and stats["pending_entities"] == 1
    assert stats["active_services"] == 2 and stats["total_services"] == 3
    assert stats["average_maturity"] == 90 and stats["maturity_level"] == "Avanzado"
    sectores = cliente.get("/api/v1/interop/dashboard/by-sector", headers=token).json()["data"]
    assert sectores[0]["sector"] == "Salud" and sectores[0]["count"] == 2


def test_reportes_generados_usan_datos_reales(cliente, token):
    ejecutivo = cliente.post("/api/v1/interop/reports/generate", headers=token,
                             json={"report_type": "executive"})
    assert ejecutivo.status_code == 200, ejecutivo.text
    texto = str(ejecutivo.json())
    assert "65.5" not in texto and "72.3" not in texto

    ministerio = cliente.get("/api/v1/entities/?search=Ministerio", headers=token).json()
    entidad_id = (ministerio.get("items") or ministerio)[0]["id"]
    madurez = cliente.post("/api/v1/interop/reports/generate", headers=token,
                           json={"report_type": "maturity", "entity_id": entidad_id})
    assert madurez.status_code == 200, madurez.text
    assert "90" in str(madurez.json())


# ---------------- Auditoria de seguridad con datos reales ----------------

def test_auditoria_cuenta_los_accesos_reales(cliente, token):
    cfg = get_settings()
    cliente.post("/api/v1/auth/login", json={"email": "intruso@prueba.co", "password": "mala"})
    cliente.post("/api/v1/auth/login", json={"email": cfg.ADMIN_EMAIL, "password": cfg.ADMIN_PASSWORD})
    datos = cliente.get("/api/v1/seguridad/auditoria", headers=token).json()
    assert datos["ultimos_7_dias"]["login_fallido"] == 1
    assert datos["ultimos_7_dias"]["login_ok"] == 1
    assert sum(d["correctos"] + d["fallidos"] for d in datos["por_dia"]) == 2
    nombres = {c["nombre"]: c for c in datos["controles"]}
    assert nombres["Registro de auditoría"]["estado"] == "ok"
    assert nombres["Doble factor (MFA)"]["estado"] == "falla"  # no se finge lo que no existe
    assert 0 < datos["puntaje"] < 100
    assert datos["detalle_completo"] is True and datos["eventos"][0]["usuario"] == cfg.ADMIN_EMAIL


def test_auditoria_oculta_datos_personales_al_usuario(cliente):
    cliente.post("/api/v1/auth/login", json={"email": "intruso@prueba.co", "password": "mala"})
    visor = {"Authorization": "Bearer " + create_access_token("visor@prueba.co", "viewer", "Visor")}
    datos = cliente.get("/api/v1/seguridad/auditoria", headers=visor).json()
    evento = datos["eventos"][0]
    assert evento["usuario"] == "i***@prueba.co"
    assert evento["ip"] is None and evento["detalle"] is None
    assert datos["detalle_completo"] is False


def test_auditoria_exige_token(cliente):
    assert cliente.get("/api/v1/seguridad/auditoria").status_code == 401
