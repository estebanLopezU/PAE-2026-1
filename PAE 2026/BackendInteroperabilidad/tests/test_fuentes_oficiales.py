"""Pruebas de las evidencias oficiales (FURAG, ITA y datos.gov.co) sin salir a internet."""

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
from app.models.fuentes_oficiales import EvidenciaOficial, FuenteEntidad
from app.models.sector import Sector
from app.security import create_access_token
from app.services import fuentes_oficiales as fo

ADMIN = {"Authorization": "Bearer " + create_access_token("admin@prueba.co", "admin", "Admin")}
USUARIO = {"Authorization": "Bearer " + create_access_token("ana@prueba.co", "analyst", "Ana")}

# Filas con la misma forma que devuelven las APIs reales.
FURAG = [
    {"c_digo_sigep": "00018", "entidad": "DEPARTAMENTO ADMINISTRATIVO DE LA PRESIDENCIA DE LA REPUBLICA", "vigencia": "2025",
     "id_indice": "POL07", "puntaje_entidad": "73.94", "promedio_grupo_par": "70.1", "quintil_grupo_par": "3"},
    {"c_digo_sigep": "00018", "entidad": "DEPARTAMENTO ADMINISTRATIVO DE LA PRESIDENCIA DE LA REPUBLICA", "vigencia": "2025",
     "id_indice": "I15", "puntaje_entidad": "81.2", "promedio_grupo_par": "66", "quintil_grupo_par": "4"},
    {"c_digo_sigep": "18", "entidad": "DEPARTAMENTO ADMINISTRATIVO DE LA PRESIDENCIA DE LA REPUBLICA", "vigencia": "2024",
     "id_indice": "POL07", "puntaje_entidad": "70.5", "promedio_grupo_par": "68", "quintil_grupo_par": "3"},
]
ITA = [
    {"numero_documento": "899999083", "sujeto_obligado": "DEPARTAMENTO ADMINISTRATIVO DE LA PRESIDENCIA DE LA REPÚBLICA",
     "categoria": "9. DATOS ABIERTOS", "puntaje_categoria": "90.00", "indicador_autodiagnostico": "95.00",
     "fecha_reporte_autodiagnostico": "30-07-2026"},
    {"numero_documento": "899999083", "sujeto_obligado": "DEPARTAMENTO ADMINISTRATIVO DE LA PRESIDENCIA DE LA REPÚBLICA",
     "categoria": "15. ANEXO 3. CONDICIONES TÉCNICAS MÍNIMAS  Y DE SEGURIDAD DIGITAL WEB", "puntaje_categoria": "80.00",
     "indicador_autodiagnostico": "95.00", "fecha_reporte_autodiagnostico": "30-07-2026"},
]
CATALOGO = {"resultSetSize": 2, "results": [
    {"permalink": "https://www.datos.gov.co/d/aaaa-1111", "resource": {"name": "Contratos", "data_updated_at": "2026-11-01T00:00:00Z"}},
    {"permalink": "https://www.datos.gov.co/d/bbbb-2222", "resource": {"name": "Directorio", "data_updated_at": "2023-01-01T00:00:00Z"}},
]}


def falsa_api(url, params):
    consulta = params.get("$query", "")
    if fo.DATASET_FURAG in url:
        if "max(vigencia)" in consulta:
            return [{"v": "2025"}]
        return [f for f in FURAG if f"'{f['c_digo_sigep']}'" in consulta]
    if fo.DATASET_ITA in url:
        if "max(periodo_medicion)" in consulta:
            return [{"numero_documento": n, "p": "2026"} for n in {f["numero_documento"] for f in ITA}
                    if f"'{n}'" in consulta]
        return [f for f in ITA if f"'{f['numero_documento']}'" in consulta]
    if fo.DATASET_UBICACION in url:
        return [{"c_digo_entidad_sigep": "0018", "latitud_entidad": "4.5964", "longitud_entidad": "-74.0770",
                 "direcci_n_entidad": "KR 8 # 7 - 26", "municipio": "Bogotá D.C.", "departamento": "Bogotá D.C."}] \
            if "'0018'" in consulta else []
    if url == fo.CATALOGO:
        return CATALOGO if params.get("attribution", "").startswith("Departamento Administrativo de la Presidencia") else {"resultSetSize": 0, "results": []}
    raise AssertionError(f"URL inesperada {url}")


@pytest.fixture()
def entorno(monkeypatch, tmp_path):
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(bind=engine)
    Sesion = sessionmaker(bind=engine)
    db = Sesion()
    db.add(Sector(name="Interior", code="INT"))
    db.commit()
    db.add_all([Entity(name="Presidencia de la República", nit="1", sector_id=1),
                Entity(name="Ecopetrol", nit="2", sector_id=1)])
    db.commit()
    mapa = tmp_path / "mapa.json"
    mapa.write_text('{"entidades": {"Presidencia de la República": {"codigo_sigep": "00018", "nit_ita": "899999083",'
                    ' "atribuciones_datos_abiertos": ["Departamento Administrativo de la Presidencia de La República - DAPRE, Bogotá D.C."]},'
                    ' "Ecopetrol": {"codigo_sigep": null, "nit_ita": null, "atribuciones_datos_abiertos": []}}}', encoding="utf-8")
    monkeypatch.setattr(fo, "MAPA", mapa)
    monkeypatch.setattr(fo, "obtener_json", falsa_api)
    monkeypatch.setattr(fo.time, "sleep", lambda s: None)

    def _db():
        s = Sesion()
        try:
            yield s
        finally:
            s.close()

    app.dependency_overrides[get_db] = _db
    app_main._request_log.clear()
    yield db, TestClient(app)
    app.dependency_overrides.clear()
    app_main._request_log.clear()
    db.close()


def test_el_codigo_sigep_se_busca_en_todos_sus_formatos():
    assert fo.variantes_codigo("00018") == ["00018", "18"]
    assert "6,418" in fo.variantes_codigo("06418")
    assert fo.codigo_normal("6,418") == fo.codigo_normal("06418") == "6418"


def test_la_sincronizacion_guarda_las_tres_fuentes(entorno):
    db, _ = entorno
    r = fo.sincronizar(db, disparada_por="prueba")
    assert r["estado"] == "ok", r
    assert (r["furag"], r["ita"], r["datos_abiertos"]) == (1, 1, 1)
    furag = db.query(EvidenciaOficial).filter_by(fuente="furag").one()
    assert furag.puntaje == 73.94 and furag.vigencia == "2025"
    # El historial junta vigencias aunque el codigo venga con otro formato.
    assert '"2024": 70.5' in furag.detalle
    assert "daed-z4fw" in furag.url_verificacion
    datos = db.query(EvidenciaOficial).filter_by(fuente="datos_abiertos").one()
    assert datos.puntaje == 2
    # Queda en su ubicación oficial del Directorio Georreferenciado del MinTIC.
    assert r["ubicaciones"] == 1
    presidencia = db.query(Entity).join(FuenteEntidad, FuenteEntidad.entity_id == Entity.id).filter(
        FuenteEntidad.codigo_sigep.isnot(None)).first()
    assert (presidencia.latitude, presidencia.longitude, presidencia.address) == (4.5964, -74.077, "KR 8 # 7 - 26")


def test_una_entidad_que_no_esta_en_las_fuentes_no_tiene_evidencia(entorno):
    db, _ = entorno
    fo.sincronizar(db)
    ecopetrol = db.query(Entity).filter_by(name="Ecopetrol").one()
    assert db.query(EvidenciaOficial).filter_by(entity_id=ecopetrol.id).count() == 0
    vista = fo.evidencias_de(db, ecopetrol.id)
    assert vista["con_alguna_evidencia"] is False
    assert not any(c["con_evidencia"] for c in vista["criterios"].values())


def test_cada_criterio_muestra_de_que_fuente_sale(entorno):
    db, _ = entorno
    fo.sincronizar(db)
    presidencia = db.query(Entity).filter_by(name="Presidencia de la República").one()
    criterios = fo.evidencias_de(db, presidencia.id)["criterios"]
    politica = criterios["interoperability_policy"]
    assert politica["con_evidencia"] and politica["respaldos"][0]["indicador"] == "Servicios ciudadanos digitales"
    calidad = {r["fuente"] for r in criterios["data_quality"]["respaldos"]}
    assert calidad == {"ITA", "datos.gov.co"}  # el FURAG de prueba no trae I19
    # La documentacion de APIs no tiene fuente publica: nunca se marca como respaldada.
    assert criterios["api_documentation"]["con_evidencia"] is False


def test_si_una_fuente_falla_se_conserva_lo_anterior(entorno, monkeypatch):
    db, _ = entorno
    fo.sincronizar(db)

    def caida(url, params):
        raise ConnectionError("sin internet")

    monkeypatch.setattr(fo, "obtener_json", caida)
    r = fo.sincronizar(db)
    assert r["estado"] == "error"
    assert db.query(EvidenciaOficial).count() == 3


def test_entidad_nueva_se_empareja_sola_por_nombre_exacto(entorno, monkeypatch):
    db, _ = entorno
    db.add(Entity(name="Ministerio del Interior", nit="3", sector_id=1))
    db.commit()

    def api(url, params):
        consulta = params.get("$query", "")
        if fo.DATASET_FURAG in url and "like" in consulta:
            return [{"c_digo_sigep": "08008", "entidad": "MINISTERIO DEL INTERIOR"},
                    {"c_digo_sigep": "99999", "entidad": "FONDO DEL MINISTERIO DEL INTERIOR"}]
        if fo.DATASET_ITA in url and "like" in consulta:
            return [{"numero_documento": "830114475", "sujeto_obligado": "MINISTERIO DEL INTERIOR"}]
        if url == fo.CATALOGO and "q" in params:
            return {"results": [{"resource": {"attribution": "Ministerio del Interior - MinInterior, Bogotá D.C."}},
                                {"resource": {"attribution": "Fondo del Ministerio del Interior"}}]}
        return falsa_api(url, params)

    monkeypatch.setattr(fo, "obtener_json", api)
    fo.asegurar_correspondencias(db)
    nueva = db.query(FuenteEntidad).join(Entity, Entity.id == FuenteEntidad.entity_id).filter(Entity.name == "Ministerio del Interior").one()
    assert (nueva.codigo_sigep, nueva.nit_ita, nueva.origen) == ("08008", "830114475", "automatico")
    assert "Fondo" not in nueva.atribuciones


def test_api_usuario_ve_y_solo_el_admin_actualiza(entorno, monkeypatch):
    db, cliente = entorno
    fo.sincronizar(db)
    presidencia = db.query(Entity).filter_by(name="Presidencia de la República").one()
    r = cliente.get(f"/api/v1/fuentes-oficiales/entidad/{presidencia.id}", headers=USUARIO)
    assert r.status_code == 200
    assert r.json()["fuentes"]["furag"]["puntaje"] == 73.94
    r = cliente.get("/api/v1/fuentes-oficiales/resumen", headers=USUARIO)
    assert r.json()["con_furag"] == 1 and r.json()["sin_evidencia"] == 1
    assert cliente.post("/api/v1/fuentes-oficiales/sincronizar", headers=USUARIO).status_code == 403
    monkeypatch.setattr("app.api.v1.endpoints.fuentes_oficiales._sincronizar_en_segundo_plano", lambda quien: None)
    assert cliente.post("/api/v1/fuentes-oficiales/sincronizar", headers=ADMIN).status_code == 202
    assert cliente.get("/api/v1/fuentes-oficiales/entidad/999", headers=USUARIO).status_code == 404


def test_el_mapa_revisado_no_tiene_entidades_repetidas_con_codigos_distintos():
    import json
    mapa = json.loads((Path(__file__).resolve().parents[1] / "app" / "data" / "fuentes_oficiales.json").read_text(encoding="utf-8"))
    entidades = mapa["entidades"]
    assert len(entidades) == 124
    assert sum(1 for v in entidades.values() if v["codigo_sigep"]) >= 110


def test_corregir_nits_reemplaza_los_de_demostracion(monkeypatch, tmp_path):
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(bind=engine)
    db = sessionmaker(bind=engine)()
    db.add(Sector(name="Interior", code="INT"))
    db.commit()
    # El NIT de demostración del primero coincide con el real del segundo: debe liberarse antes.
    db.add_all([Entity(name="A", nit="899999011", sector_id=1), Entity(name="B", nit="899999001", sector_id=1),
                Entity(name="B repetida", nit="899999002", sector_id=1), Entity(name="Sin NIT", nit="899999003", sector_id=1),
                Entity(name="Editada", nit="123456789", sector_id=1), Entity(name="Nueva", nit="899999004", sector_id=1)])
    db.commit()
    mapa = tmp_path / "mapa.json"
    mapa.write_text('{"entidades": {"A": {"nit": "860062187"}, "B": {"nit": "899999011"}, "B repetida": {"nit": null},'
                    ' "Sin NIT": {"nit": null}, "Editada": {"nit": "800000000"}}}', encoding="utf-8")
    monkeypatch.setattr(fo, "MAPA", mapa)
    assert fo.corregir_nits(db) == 4
    nits = {e.name: e.nit for e in db.query(Entity).all()}
    assert nits == {"A": "860062187", "B": "899999011", "B repetida": None, "Sin NIT": None,
                    "Editada": "123456789",  # escrita a mano: no se toca
                    "Nueva": "899999004"}    # no está en la lista revisada
    assert fo.corregir_nits(db) == 0         # idempotente


def test_mapa_revisado_tiene_nits_reales_unicos():
    import json
    datos = json.loads(fo.MAPA.read_text(encoding="utf-8"))["entidades"]
    nits = [v["nit"] for v in datos.values() if v.get("nit")]
    assert len(nits) >= 116 and len(nits) == len(set(nits))
    assert all(len(n) == 9 and n.isdigit() for n in nits)


def test_entidades_sin_nit_se_listan_y_registrar_exige_nit(entorno):
    db, cliente = entorno
    db.query(Entity).filter_by(name="Ecopetrol").one().nit = None
    db.commit()
    r = cliente.get("/api/v1/entities/", headers=USUARIO)
    assert r.status_code == 200
    assert {e["name"]: e["nit"] for e in r.json()["items"]}["Ecopetrol"] is None
    r = cliente.post("/api/v1/entities/", headers=ADMIN, json={"name": "Nueva", "sector_id": 1})
    assert r.status_code == 422


# --- NIT real, ubicación oficial y búsqueda en el ITA por NIT ---

@pytest.mark.verificacion_real
def test_verificar_nit_usa_ita_y_luego_secop(monkeypatch):
    consultas = []

    def falso(dataset, consulta):
        consultas.append(dataset)
        if dataset == fo.DATASET_ITA:
            return [{"sujeto_obligado": "MINISTERIO X"}] if "899999090" in consulta else []
        return [{"entidad": "ALCALDIA Y"}] if "800000001" in consulta else []

    monkeypatch.setattr(fo, "_soda", falso)
    assert fo.verificar_nit("899.999.090-2") == {"nombre": "MINISTERIO X", "fuente": "ITA - Procuraduría"}
    assert fo.verificar_nit("800000001") == {"nombre": "ALCALDIA Y", "fuente": "SECOP II"}
    assert fo.verificar_nit("123456789") is None       # no existe en ninguna fuente
    assert fo.verificar_nit("12") is None              # formato inválido: ni se consulta
    assert fo.limpiar_nit("899.999.090-2") == "899999090"


def test_ubicaciones_solo_dentro_de_colombia(monkeypatch):
    monkeypatch.setattr(fo, "_soda", lambda d, q: [
        {"c_digo_entidad_sigep": "0004", "latitud_entidad": "4.5943", "longitud_entidad": "-74.0757",
         "direcci_n_entidad": "KR 8 # 6C - 38", "municipio": "Bogotá D.C.", "departamento": "Bogotá D.C."},
        {"c_digo_entidad_sigep": "0099", "latitud_entidad": "-74.07", "longitud_entidad": "4.59"},  # invertida
        {"c_digo_entidad_sigep": "0100", "latitud_entidad": ""},
    ])
    u = fo.consultar_ubicaciones(["00004", "00099", "00100"])
    assert list(u) == [fo.codigo_normal("0004")]
    assert u[fo.codigo_normal("00004")]["direccion"] == "KR 8 # 6C - 38"


def test_emparejar_busca_el_ita_primero_por_nit(monkeypatch):
    def falso(dataset, consulta):
        if dataset == fo.DATASET_ITA and "numero_documento='899999090'" in consulta:
            return [{"numero_documento": "899999090"}]
        return []
    monkeypatch.setattr(fo, "_soda", falso)
    monkeypatch.setattr(fo, "obtener_json", lambda url, params: {"results": []})
    pares = fo.emparejar_automatico("Nombre escrito distinto", "899999090")
    assert pares["nit_ita"] == "899999090"
