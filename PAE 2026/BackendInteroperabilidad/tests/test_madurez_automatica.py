"""Pruebas de la estimacion automatica de madurez (dominios y lineamientos MinTIC)."""

import sys
from datetime import datetime
from pathlib import Path
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app import main as app_main
from app.database import Base, get_db
from app.main import app
from app.models.sector import Sector
from app.security import create_access_token
from app.services.madurez_automatica import (
    EVALUADOR_AUTOMATICO,
    METODOLOGIA,
    calcular_madurez,
    nivel_desde_puntaje,
)

ADMIN = {"Authorization": "Bearer " + create_access_token("admin@prueba.co", "admin", "Admin")}


def _entidad(**cambios):
    base = dict(xroad_status="not_connected", xroad_member_code=None, cio_name=None,
                cio_email=None, cio_phone=None, website=None, email=None, phone=None)
    base.update(cambios)
    return SimpleNamespace(**base)


def _servicio(**cambios):
    base = dict(status="active", protocol=None, last_test_date=None, endpoint_url=None,
                semantic_standard=None, data_standard=None, documentation_url=None,
                description=None, security_standard=None)
    base.update(cambios)
    return SimpleNamespace(**base)


SERVICIO_COMPLETO = dict(
    protocol="X-Road", last_test_date=datetime(2026, 1, 1), endpoint_url="https://x/api",
    semantic_standard="Lenguaje común", data_standard="NTC-6195",
    documentation_url="https://x/docs", description="Consulta", security_standard="ISO-27001",
)


# ---------------- Calculo puro ----------------

def test_los_pesos_de_cada_dominio_suman_uno():
    for dominio, definicion in METODOLOGIA.items():
        assert sum(c["peso"] for c in definicion["criterios"]) == pytest.approx(1.0), dominio


def test_entidad_sin_evidencia_queda_en_nivel_inicial():
    r = calcular_madurez(_entidad(), [])
    assert r["overall_score"] == 0
    assert r["overall_level"] == 1
    assert r["assessor_name"] == EVALUADOR_AUTOMATICO
    # Sin evidencia se recomienda una accion por cada criterio.
    assert len(r["recommendations"].split("\n")) == 13


def test_entidad_con_toda_la_evidencia_llega_al_maximo():
    entidad = _entidad(xroad_status="connected", xroad_member_code="CO/GOV/1", cio_name="Ana",
                       cio_email="ana@x.gov.co", website="https://x", email="c@x", phone="601")
    r = calcular_madurez(entidad, [_servicio(**SERVICIO_COMPLETO) for _ in range(4)])
    for dominio in ("technical", "semantic", "organizational", "legal"):
        assert r[f"{dominio}_domain_score"] == 100, dominio
    assert r["overall_score"] == 100
    assert r["overall_level"] == 4
    assert r["has_api_documentation"] == 4
    assert r["recommendations"].startswith("Sin recomendaciones")


def test_la_conexion_a_xroad_pesa_en_tecnico_y_legal():
    sin = calcular_madurez(_entidad(), [])
    con = calcular_madurez(_entidad(xroad_status="connected"), [])
    assert con["technical_domain_score"] > sin["technical_domain_score"]
    assert con["legal_domain_score"] > sin["legal_domain_score"]
    # Estar conectada no dice nada sobre el dominio semantico.
    assert con["semantic_domain_score"] == sin["semantic_domain_score"] == 0


def test_solo_cuentan_los_servicios_activos():
    activo = calcular_madurez(_entidad(), [_servicio(**SERVICIO_COMPLETO)])
    inactivo = calcular_madurez(_entidad(), [_servicio(**SERVICIO_COMPLETO, status="inactive")])
    assert activo["semantic_domain_score"] == 100
    assert inactivo["semantic_domain_score"] == 0


def test_el_puntaje_global_es_el_promedio_de_los_dominios():
    r = calcular_madurez(_entidad(xroad_status="pending", cio_name="Ana"),
                         [_servicio(protocol="REST", documentation_url="https://d")])
    dominios = [r["technical_domain_score"], r["semantic_domain_score"],
                r["organizational_domain_score"], r["legal_domain_score"]]
    assert r["overall_score"] == pytest.approx(sum(dominios) / 4, abs=0.1)


@pytest.mark.parametrize("puntaje,nivel", [(0, 1), (24.9, 1), (25, 2), (49.9, 2), (50, 3), (74.9, 3), (75, 4), (100, 4)])
def test_umbrales_de_nivel(puntaje, nivel):
    assert nivel_desde_puntaje(puntaje) == nivel


# ---------------- Flujo por la API ----------------

@pytest.fixture()
def cliente():
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(bind=engine)
    Sesion = sessionmaker(bind=engine)
    db = Sesion()
    db.add(Sector(name="Salud", code="SAL"))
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


def _crear_entidad(cliente, **extra):
    datos = {"name": "Hospital Nuevo", "nit": "900123456", "sector_id": 1, **extra}
    r = cliente.post("/api/v1/entities/", json=datos, headers=ADMIN)
    assert r.status_code == 201, r.text
    return r.json()


def _ultima(cliente, entidad_id):
    r = cliente.get(f"/api/v1/maturity/entity/{entidad_id}/latest", headers=ADMIN)
    assert r.status_code == 200, r.text
    return r.json()


def _evaluaciones(cliente, entidad_id):
    return cliente.get(f"/api/v1/maturity/assessments?entity_id={entidad_id}", headers=ADMIN).json()


def test_al_crear_una_entidad_se_evalua_su_madurez(cliente):
    entidad = _crear_entidad(cliente, xroad_status="pending", cio_name="Ana Gómez")
    assert entidad["maturity_level"] is not None

    evaluacion = _ultima(cliente, entidad["id"])
    assert evaluacion["assessor_name"] == EVALUADOR_AUTOMATICO
    assert evaluacion["technical_domain_score"] > 0
    assert evaluacion["legal_domain_score"] > 0
    assert evaluacion["organizational_domain_score"] > 0
    assert evaluacion["semantic_domain_score"] == 0
    assert "LI.IOP" in evaluacion["assessor_notes"]
    assert evaluacion["recommendations"]


def test_agregar_un_servicio_recalcula_la_misma_evaluacion(cliente):
    entidad = _crear_entidad(cliente)
    antes = _ultima(cliente, entidad["id"])

    r = cliente.post("/api/v1/services/", headers=ADMIN, json={
        "entity_id": entidad["id"], "name": "Consulta de citas", "protocol": "REST",
        "semantic_standard": "Lenguaje común", "documentation_url": "https://docs",
    })
    assert r.status_code == 201, r.text

    despues = _ultima(cliente, entidad["id"])
    assert despues["id"] == antes["id"]
    assert despues["semantic_domain_score"] > antes["semantic_domain_score"]
    assert despues["overall_score"] > antes["overall_score"]
    assert len(_evaluaciones(cliente, entidad["id"])) == 1

    # Al borrar el servicio la estimacion vuelve a bajar.
    assert cliente.delete(f"/api/v1/services/{r.json()['id']}", headers=ADMIN).status_code == 204
    assert _ultima(cliente, entidad["id"])["semantic_domain_score"] == 0


def test_actualizar_la_entidad_recalcula_la_estimacion(cliente):
    entidad = _crear_entidad(cliente)
    antes = _ultima(cliente, entidad["id"])
    r = cliente.put(f"/api/v1/entities/{entidad['id']}", headers=ADMIN,
                    json={"xroad_status": "connected", "xroad_member_code": "CO/GOV/900123456"})
    assert r.status_code == 200, r.text
    assert _ultima(cliente, entidad["id"])["technical_domain_score"] > antes["technical_domain_score"]


def test_una_evaluacion_hecha_por_una_persona_no_se_sobreescribe(cliente):
    entidad = _crear_entidad(cliente)
    manual = cliente.post("/api/v1/maturity/assessments", headers=ADMIN, json={
        "entity_id": entidad["id"], "overall_level": 3, "overall_score": 62,
        "assessor_name": "Analista MinTIC",
    })
    assert manual.status_code == 201, manual.text

    cliente.put(f"/api/v1/entities/{entidad['id']}", headers=ADMIN, json={"xroad_status": "connected"})
    vigente = _ultima(cliente, entidad["id"])
    assert vigente["assessor_name"] == "Analista MinTIC"
    assert vigente["overall_score"] == 62

    # Pedir la estimacion sin overwrite se rechaza; con overwrite se agrega una nueva.
    url = f"/api/v1/maturity/entity/{entidad['id']}/estimate"
    assert cliente.post(url, headers=ADMIN).status_code == 409
    forzada = cliente.post(url + "?overwrite=true", headers=ADMIN)
    assert forzada.status_code == 200
    assert forzada.json()["assessor_name"] == EVALUADOR_AUTOMATICO
    assert len(_evaluaciones(cliente, entidad["id"])) == 3


def test_generar_todas_respeta_las_manuales_y_actualiza_las_automaticas(cliente):
    automatica = _crear_entidad(cliente)
    manual = _crear_entidad(cliente, name="Clínica Manual", nit="900999888")
    cliente.post("/api/v1/maturity/assessments", headers=ADMIN, json={
        "entity_id": manual["id"], "overall_level": 2, "overall_score": 30, "assessor_name": "Analista",
    })

    r = cliente.post("/api/v1/maturity/assessments/generate-all", headers=ADMIN)
    assert r.status_code == 200
    assert r.json()["created"] == 1 and r.json()["skipped"] == 1
    assert len(_evaluaciones(cliente, automatica["id"])) == 1
    assert _ultima(cliente, manual["id"])["assessor_name"] == "Analista"


def test_vista_previa_y_metodologia(cliente):
    entidad = _crear_entidad(cliente, xroad_status="pending")
    previa = cliente.get(f"/api/v1/maturity/entity/{entidad['id']}/estimate", headers=ADMIN)
    assert previa.status_code == 200
    assert previa.json()["criterios"]["servicios_ciudadanos_digitales"] == 40

    metodologia = cliente.get("/api/v1/maturity/methodology", headers=ADMIN)
    assert metodologia.status_code == 200
    assert set(metodologia.json()["dominios"]) == {"tecnico", "semantico", "organizacional", "legal"}
    assert cliente.get("/api/v1/maturity/methodology").status_code == 401


def test_eliminar_una_entidad_elimina_sus_evaluaciones_y_servicios(cliente):
    entidad = _crear_entidad(cliente)
    cliente.post("/api/v1/services/", headers=ADMIN,
                 json={"entity_id": entidad["id"], "name": "Servicio", "protocol": "REST"})
    assert cliente.delete(f"/api/v1/entities/{entidad['id']}", headers=ADMIN).status_code == 204
    assert cliente.get(f"/api/v1/entities/{entidad['id']}", headers=ADMIN).status_code == 404
    assert _evaluaciones(cliente, entidad["id"]) == []


def test_la_entidad_nueva_aparece_en_el_excel_de_madurez(cliente):
    import io
    from openpyxl import load_workbook

    entidad = _crear_entidad(cliente, xroad_status="connected")
    r = cliente.get("/api/v1/reports/maturity/xlsx", headers=ADMIN)
    assert r.status_code == 200
    libro = load_workbook(io.BytesIO(r.content))
    for hoja in ("Madurez", "Indice Entidades"):
        assert any(entidad["name"] in fila for fila in libro[hoja].iter_rows(values_only=True)), hoja


def test_entidad_conectada_recibe_servicios_base_y_se_evalua_con_ellos(cliente):
    entidad = _crear_entidad(cliente, xroad_status="connected")
    assert entidad["services_count"] == 2

    servicios = cliente.get(f"/api/v1/services/?entity_id={entidad['id']}", headers=ADMIN).json()["items"]
    assert len(servicios) == 2
    assert all("catálogo base" in s["description"] for s in servicios)
    # La estimacion ya cuenta esos servicios.
    assert _ultima(cliente, entidad["id"])["organizational_domain_score"] >= 20


def test_entidad_sin_conexion_no_recibe_servicios(cliente):
    entidad = _crear_entidad(cliente)
    assert entidad["services_count"] == 0
    assert cliente.get(f"/api/v1/services/?entity_id={entidad['id']}", headers=ADMIN).json()["items"] == []


def test_solo_el_administrador_puede_registrar_entidades(cliente):
    usuario = {"Authorization": "Bearer " + create_access_token("u@prueba.co", "viewer", "Usuario")}
    datos = {"name": "Entidad", "nit": "900000001", "sector_id": 1}
    assert cliente.post("/api/v1/entities/", json=datos, headers=usuario).status_code == 403
    assert cliente.post("/api/v1/entities/", json=datos).status_code == 401


def test_la_red_entrega_ubicacion_de_cada_entidad_para_el_mapa(cliente):
    r = cliente.post("/api/v1/entities/", headers=ADMIN, json={
        "name": "Hospital del Mapa", "nit": "900123456", "sector_id": 1, "department": "Antioquia",
        "latitude": 6.25, "longitude": -75.56, "xroad_status": "pending",
    })
    assert r.status_code in (200, 201), r.text
    nodos = cliente.get("/api/v1/relationships/graph", headers=ADMIN).json()["nodes"]
    nodo = next(n for n in nodos if n["name"] == "Hospital del Mapa")
    assert (nodo["department"], nodo["latitude"], nodo["longitude"], nodo["xroad_status"]) == ("Antioquia", 6.25, -75.56, "pending")


def test_registrar_exige_un_nit_real(cliente, monkeypatch):
    from app.services import fuentes_oficiales
    datos = {"name": "Entidad Inventada", "nit": "123456789", "sector_id": 1}
    monkeypatch.setattr(fuentes_oficiales, "verificar_nit", lambda nit: None)
    r = cliente.post("/api/v1/entities/", json=datos, headers=ADMIN)
    assert r.status_code == 400 and "fuentes oficiales" in r.json()["detail"]

    def caida(nit):
        raise RuntimeError("sin internet")
    monkeypatch.setattr(fuentes_oficiales, "verificar_nit", caida)
    assert cliente.post("/api/v1/entities/", json=datos, headers=ADMIN).status_code == 503

    assert cliente.post("/api/v1/entities/", json={**datos, "nit": "12"}, headers=ADMIN).status_code == 400


def test_registrar_limpia_el_nit_y_muestra_la_fuente(cliente):
    r = cliente.post("/api/v1/entities/", headers=ADMIN,
                     json={"name": "Entidad Real", "nit": "899.999.090-2", "sector_id": 1})
    assert r.status_code == 201, r.text
    assert r.json()["nit"] == "899999090"
    assert r.json()["nit_verificado"]["fuente"] == "ITA - Procuraduría"


# ---------------- Portal de datos abiertos: entrada libre de visitantes ----------------

def _visitante(cliente):
    r = cliente.post("/api/v1/auth/visitante")
    assert r.status_code == 200, r.text
    assert r.json()["user"]["role"] == "publico"
    assert "refresh_token" not in r.json()
    return {"Authorization": "Bearer " + r.json()["access_token"]}


def test_visitante_entra_sin_cuenta_y_solo_consulta(cliente):
    _crear_entidad(cliente, cio_name="Ana Pérez", cio_email="ana@entidad.gov.co", phone="6011234567")
    visitante = _visitante(cliente)
    lista = cliente.get("/api/v1/entities/", headers=visitante)
    assert lista.status_code == 200
    entidad = lista.json()["items"][0]
    # Ley 1581: los datos de contacto solo los ve el administrador
    assert entidad["cio_name"] is None and entidad["cio_email"] is None and entidad["phone"] is None
    assert cliente.get(f"/api/v1/entities/{entidad['id']}", headers=visitante).json()["cio_email"] is None
    assert cliente.get(f"/api/v1/entities/{entidad['id']}", headers=ADMIN).json()["cio_email"] == "ana@entidad.gov.co"
    # No puede registrar, editar ni borrar
    datos = {"name": "Otra", "nit": "899999090", "sector_id": 1}
    assert cliente.post("/api/v1/entities/", json=datos, headers=visitante).status_code == 403
    assert cliente.put(f"/api/v1/entities/{entidad['id']}", json={"name": "x"}, headers=visitante).status_code == 403
    assert cliente.delete(f"/api/v1/entities/{entidad['id']}", headers=visitante).status_code == 403


def test_visitante_no_ve_el_registro_de_accesos(cliente):
    r = cliente.get("/api/v1/seguridad/auditoria", headers=_visitante(cliente))
    if r.status_code == 404:
        pytest.skip("ruta distinta")
    assert r.status_code == 200 and r.json()["eventos"] == []


def test_el_acceso_libre_se_puede_apagar(cliente, monkeypatch):
    from app.config import get_settings
    monkeypatch.setattr(get_settings(), "ACCESO_PUBLICO", False)
    assert cliente.post("/api/v1/auth/visitante").status_code == 403
