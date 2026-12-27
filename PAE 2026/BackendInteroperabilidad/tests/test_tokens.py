"""El token de renovación no sirve para entrar; solo el de acceso."""
from fastapi.testclient import TestClient

from app.main import app
from app.security import create_access_token, create_refresh_token


def test_token_de_renovacion_no_da_acceso():
    cliente = TestClient(app)
    refresh = create_refresh_token("alguien@prueba.co", "admin", "Alguien")
    r = cliente.get("/api/v1/fuentes-oficiales/resumen", headers={"Authorization": f"Bearer {refresh}"})
    assert r.status_code == 401


def test_token_de_acceso_si_da_acceso():
    cliente = TestClient(app)
    acceso = create_access_token("alguien@prueba.co", "viewer", "Alguien")
    r = cliente.get("/api/v1/maturity/levels", headers={"Authorization": f"Bearer {acceso}"})
    assert r.status_code == 200


def test_la_documentacion_se_puede_apagar(monkeypatch):
    import importlib
    from app import config, main
    monkeypatch.setenv("API_DOCS_PUBLICAS", "false")
    config.get_settings.cache_clear()
    try:
        app_sin_docs = importlib.reload(main).app
        cliente = TestClient(app_sin_docs)
        assert cliente.get("/api/docs").status_code == 404
        assert cliente.get("/openapi.json").status_code == 404
    finally:
        monkeypatch.delenv("API_DOCS_PUBLICAS")
        config.get_settings.cache_clear()
        importlib.reload(main)


def test_analizador_rechaza_direcciones_internas():
    from app.services.api_analyzer import destino_permitido
    for url in ("http://127.0.0.1:8000", "http://localhost", "http://10.0.0.5", "http://192.168.1.1",
                "http://169.254.169.254/latest/meta-data", "http://[::1]/", "http://postgres:5432",
                "ftp://ejemplo.gov.co", "http://8.8.8.8:5432", "http://0.0.0.0"):
        assert not destino_permitido(url), url
    assert destino_permitido("https://8.8.8.8")


def test_endpoint_de_analisis_no_visita_la_red_interna():
    cliente = TestClient(app)
    acceso = create_access_token("alguien@prueba.co", "viewer", "Alguien")
    r = cliente.post("/api/v1/interop/api-analysis/analyze", headers={"Authorization": f"Bearer {acceso}"},
                     json={"base_url": "http://127.0.0.1:8000", "entity_name": "x"})
    assert r.status_code == 400
    assert "127.0.0.1" not in r.text or "no se permiten" in r.text.lower()


def test_excel_y_csv_no_ejecutan_formulas():
    from app.api.v1.endpoints.reports import _celda_segura
    assert _celda_segura("=HYPERLINK(\"http://x\")") == "'=HYPERLINK(\"http://x\")"
    assert _celda_segura("@SUM(A1)").startswith("'")
    assert _celda_segura("Ministerio de TIC") == "Ministerio de TIC"
    assert _celda_segura(-5) == -5


def test_login_tarda_igual_exista_o_no_el_correo(monkeypatch):
    from app import security
    llamadas = []
    monkeypatch.setattr(security, "verify_password", lambda p, h: llamadas.append(h) or False)

    class Consulta:
        def filter(self, *a): return self
        def first(self): return None

    class Sesion:
        def query(self, *a): return Consulta()

    assert security.autenticar_db(Sesion(), "nadie@prueba.co", "x") is None
    assert llamadas, "con un correo inexistente también debe verificarse un hash"


def test_ip_del_visitante_detras_de_render(monkeypatch):
    from types import SimpleNamespace
    from app.main import _ip_cliente
    peticion = SimpleNamespace(headers={"cf-connecting-ip": "203.0.113.7"}, client=SimpleNamespace(host="10.0.0.1"))
    monkeypatch.delenv("RENDER", raising=False)
    assert _ip_cliente(peticion) == "10.0.0.1"      # fuera de Render no se confía en la cabecera
    monkeypatch.setenv("RENDER", "true")
    assert _ip_cliente(peticion) == "203.0.113.7"   # en Render, la IP real que pone Cloudflare


def test_refresh_con_token_mal_formado_es_401():
    cliente = TestClient(app)
    for malo in ("x", "a.b", "a.b.c"):
        r = cliente.post("/api/v1/auth/refresh", json={"refresh_token": malo})
        assert r.status_code == 401, malo
