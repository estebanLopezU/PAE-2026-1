"""Pruebas del conector del inventario oficial (X-Road de la AND y madurez del MinTIC).

Solo usan archivos de ejemplo en memoria: nunca consultan una fuente real.
"""

import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app import main as app_main
from app.database import Base, get_db
from app.main import app
from app.models.entity import Entity
from app.models.maturity import MaturityAssessment
from app.models.sector import Sector
from app.security import create_access_token
from app.services import inventario_oficial as io
from app.services import madurez_automatica as ma

ADMIN = {"Authorization": "Bearer " + create_access_token("admin@prueba.co", "admin", "Admin")}
VISITANTE = {"Authorization": "Bearer " + create_access_token("visitante", "publico", "Visitante")}


@pytest.fixture()
def sesion():
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(bind=engine)
    Sesion = sessionmaker(bind=engine)
    db = Sesion()
    salud = Sector(name="Salud", code="SAL")
    db.add(salud)
    db.flush()
    db.add_all([
        Entity(name="Ministerio de Salud", acronym="MINSALUD", nit="899999083", sector_id=salud.id, xroad_status="pending"),
        Entity(name="Instituto Nacional de Salud", acronym="INS", nit="899999403", sector_id=salud.id, xroad_status="connected"),
        Entity(name="Superintendencia de Salud", acronym="SUPERSALUD", nit="800227956", sector_id=salud.id, xroad_status="connected"),
    ])
    db.commit()
    yield Sesion
    db.close()


@pytest.fixture()
def cliente(sesion):
    def _db():
        s = sesion()
        try:
            yield s
        finally:
            s.close()

    app.dependency_overrides[get_db] = _db
    app_main._request_log.clear()
    yield TestClient(app)
    app.dependency_overrides.clear()
    app_main._request_log.clear()


CSV_AND = (
    "NIT;Código de miembro;Nombre;Estado;Fecha de vinculación\n"
    "899.999.083-1;899999083;Ministerio de Salud y Protección Social;En producción;2021-05-10\n"
    "899999403;899999403;Instituto Nacional de Salud;En pruebas;\n"
    "900123456;900123456;Agencia Nueva de Datos;Activa;15/02/2024\n"
).encode("utf-8")


def test_lee_csv_con_punto_y_coma_y_encabezados_con_tilde():
    filas = io.leer_tabla(CSV_AND, "inventario.csv")
    assert len(filas) == 3
    assert io._campo(filas[0], "codigo_miembro") == "899999083"
    assert io._campo(filas[2], "fecha") == "15/02/2024"


def test_lee_listclients_de_xroad_sin_repetir_subsistemas():
    xml = """<ns2:clientList xmlns:ns2="http://x-road.eu/xsd/identifiers" xmlns:id="http://x-road.eu/xsd/identifiers">
      <ns2:member><ns2:id id:objectType="MEMBER"><id:xRoadInstance>CO</id:xRoadInstance>
        <id:memberClass>GOV</id:memberClass><id:memberCode>899999083</id:memberCode></ns2:id>
        <ns2:name>Ministerio de Salud</ns2:name></ns2:member>
      <ns2:member><ns2:id id:objectType="SUBSYSTEM"><id:xRoadInstance>CO</id:xRoadInstance>
        <id:memberClass>GOV</id:memberClass><id:memberCode>899999083</id:memberCode>
        <id:subsystemCode>RIPS</id:subsystemCode></ns2:id><ns2:name>Ministerio de Salud</ns2:name></ns2:member>
    </ns2:clientList>"""
    filas = io.leer_respuesta(xml)
    assert filas == [{"codigo_miembro": "899999083", "nit": "899999083", "nombre": "Ministerio de Salud",
                      "clase": "GOV", "estado": "registrado"}]


@pytest.mark.parametrize("texto,esperado", [
    ("En producción", "connected"), ("Activa", "connected"), ("", "connected"),
    ("En pruebas", "pending"), ("En trámite", "pending"),
    ("Inactiva", "not_connected"), ("Desvinculada", "not_connected"), ("Retirada", "not_connected"),
])
def test_mapea_estados_de_la_fuente(texto, esperado):
    assert io.mapear_estado(texto) == esperado


def test_carga_completa_verifica_agrega_y_marca_las_que_no_figuran(sesion):
    db = sesion()
    resultado = io.cargar(db, "xroad", io.leer_tabla(CSV_AND, "a.csv"), "archivo",
                          "Agencia Nacional Digital", "prueba", fecha_fuente="2026-12-01")
    assert resultado["estado"] == "ok"
    assert resultado["emparejadas"] == 2
    assert resultado["nuevas"] == ["Agencia Nueva de Datos"]
    por_nit = {e.nit: e for e in db.query(Entity).all()}
    assert por_nit["899999083"].xroad_status == "connected"        # antes «pendiente»
    assert por_nit["899999083"].xroad_member_code == "899999083"
    assert por_nit["899999083"].xroad_connection_date.year == 2021
    assert por_nit["899999403"].xroad_status == "pending"          # antes «conectada»
    assert por_nit["800227956"].xroad_status == "not_connected"    # no figura en la lista
    assert "no figura" in por_nit["800227956"].xroad_fuente
    nueva = por_nit["900123456"]
    assert nueva.sector.name == io.SECTOR_SIN_CLASIFICAR and nueva.xroad_status == "connected"
    assert all(e.xroad_verificado_en for e in por_nit.values())
    # La estimación de madurez se recalcula con el estado oficial
    assert db.query(MaturityAssessment).filter_by(assessor_name=ma.EVALUADOR_AUTOMATICO).count() == 4
    db.close()


def test_la_segunda_carga_reporta_las_retiradas(sesion):
    db = sesion()
    io.cargar(db, "xroad", io.leer_tabla(CSV_AND, "a.csv"), "archivo", "AND", "prueba")
    sin_ministerio = b"nit,nombre,estado\n899999403,Instituto Nacional de Salud,En pruebas\n"
    resultado = io.cargar(db, "xroad", io.leer_tabla(sin_ministerio, "b.csv"), "archivo", "AND", "prueba")
    assert "Ministerio de Salud" in resultado["retiradas"]
    db.close()


def test_carga_parcial_no_toca_las_que_no_aparecen(sesion):
    db = sesion()
    solo_una = b"nit,nombre,estado\n899999083,Ministerio de Salud,En produccion\n"
    io.cargar(db, "xroad", io.leer_tabla(solo_una, "p.csv"), "archivo", "AND", "prueba", completa=False)
    supersalud = db.query(Entity).filter_by(nit="800227956").one()
    assert supersalud.xroad_status == "connected" and supersalud.xroad_fuente is None
    db.close()


def test_un_archivo_que_no_coincide_con_nada_no_cambia_nada(sesion):
    db = sesion()
    resultado = io.cargar(db, "xroad", [{"color": "azul"}], "archivo", "AND", "prueba")
    assert resultado["estado"] == "error"
    assert db.query(Entity).filter(Entity.xroad_fuente.isnot(None)).count() == 0
    assert db.query(Entity).filter_by(nit="800227956").one().xroad_status == "connected"
    db.close()


def test_madurez_oficial_queda_por_encima_de_la_estimada_y_no_se_recalcula(sesion):
    db = sesion()
    ministerio = db.query(Entity).filter_by(nit="899999083").one()
    ma.evaluar_entidad(db, ministerio)
    db.commit()
    archivo = (b"NIT,Politico legal,Organizacional,Semantico,Tecnico,Nivel,Vigencia\n"
               b"899999083,0.6,0.7,0.5,0.8,Consolidado,2025\n")
    resultado = io.cargar(db, "madurez", io.leer_tabla(archivo, "m.csv"), "archivo", "MinTIC", "prueba")
    assert resultado["cargadas"] == 1
    vigente = ma.ultima_evaluacion(db, ministerio.id)
    assert vigente.assessor_name == ma.EVALUADOR_OFICIAL
    assert vigente.overall_score == 65.0 and vigente.technical_domain_score == 80.0
    assert "vigencia 2025" in vigente.assessor_notes and "Consolidado" in vigente.assessor_notes
    # Un cambio posterior en la entidad no reemplaza la calificación oficial
    assert ma.evaluar_entidad(db, ministerio) is None
    db.close()


def test_reemplaza_las_calificaciones_sembradas_al_azar(sesion):
    db = sesion()
    for e in db.query(Entity).all():
        db.add(MaturityAssessment(entity_id=e.id, overall_level=4, overall_score=93.0,
                                  assessor_name=ma.EVALUADOR_DEMOSTRACION))
    db.commit()
    assert ma.reemplazar_evaluaciones_de_demostracion(db) == 3
    assert db.query(MaturityAssessment).filter_by(assessor_name=ma.EVALUADOR_DEMOSTRACION).count() == 0
    assert db.query(MaturityAssessment).filter_by(assessor_name=ma.EVALUADOR_AUTOMATICO).count() == 3
    assert ma.reemplazar_evaluaciones_de_demostracion(db) == 0
    db.close()


def test_estado_lo_ve_el_visitante_y_cargar_solo_el_admin(cliente):
    r = cliente.get("/api/v1/inventario-oficial/estado", headers=VISITANTE)
    assert r.status_code == 200
    assert r.json()["xroad"]["verificadas"] == 0 and r.json()["xroad"]["total"] == 3
    archivo = {"archivo": ("a.csv", CSV_AND, "text/csv")}
    datos = {"tipo": "xroad", "fuente": "Agencia Nacional Digital", "fecha_fuente": "2026-12-01"}
    assert cliente.post("/api/v1/inventario-oficial/cargar", data=datos, files=archivo, headers=VISITANTE).status_code == 403
    r = cliente.post("/api/v1/inventario-oficial/cargar", data=datos, files=archivo, headers=ADMIN)
    assert r.status_code == 200 and r.json()["estado"] == "ok"
    estado = cliente.get("/api/v1/inventario-oficial/estado", headers=VISITANTE).json()["xroad"]
    assert estado["verificadas"] == 4 and estado["ultima_carga"]["fuente"] == "Agencia Nacional Digital"
    assert estado["ultima_carga"]["fecha_fuente"] == "2026-12-01"


def test_plantilla_y_sincronizar_sin_fuente_conectada(cliente):
    r = cliente.get("/api/v1/inventario-oficial/plantilla/xroad", headers=VISITANTE)
    assert r.status_code == 200 and r.text.startswith("nit,codigo_miembro,nombre,estado")
    assert cliente.post("/api/v1/inventario-oficial/sincronizar", headers=ADMIN).status_code == 409


def test_fuente_datos_gov_se_consulta_sin_cambiar_codigo(sesion, monkeypatch):
    from app.config import get_settings
    s = get_settings()
    monkeypatch.setattr(s, "XROAD_FUENTE", "datos_gov")
    monkeypatch.setattr(s, "XROAD_FUENTE_URL", "abcd-1234")

    class Respuesta:
        text = '[{"nit": "899999083", "nombre": "Ministerio de Salud", "estado": "Activa"}]'
        content = text.encode()

        def raise_for_status(self):
            pass

    llamadas = []
    monkeypatch.setattr(io.httpx, "get", lambda url, **kw: llamadas.append(url) or Respuesta())
    db = sesion()
    resultado = io.sincronizar_conectadas(db, "prueba")
    assert llamadas == ["https://www.datos.gov.co/resource/abcd-1234.json"]
    assert resultado["xroad"]["estado"] == "ok"
    db.close()


def test_si_la_fuente_falla_queda_registrado_y_no_cambia_nada(sesion, monkeypatch):
    from app.config import get_settings
    s = get_settings()
    monkeypatch.setattr(s, "XROAD_FUENTE", "api")
    monkeypatch.setattr(s, "XROAD_FUENTE_URL", "https://and.example/miembros")

    def falla(url, **kw):
        raise io.httpx.ConnectError("sin conexión")

    monkeypatch.setattr(io.httpx, "get", falla)
    db = sesion()
    assert io.sincronizar_conectadas(db, "prueba")["xroad"]["estado"] == "error"
    intento = io.estado(db)["xroad"]["ultimo_intento"]
    assert intento["estado"] == "error" and "no respondió" in intento["resumen"]["error"]
    assert db.query(Entity).filter(Entity.xroad_fuente.isnot(None)).count() == 0
    db.close()
