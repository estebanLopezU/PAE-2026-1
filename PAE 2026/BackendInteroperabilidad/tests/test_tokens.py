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
