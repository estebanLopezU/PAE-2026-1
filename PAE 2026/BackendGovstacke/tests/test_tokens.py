"""El token de renovación no sirve para entrar; solo el de acceso."""
from fastapi.testclient import TestClient

from app.main import app
from app.security import create_access_token, create_refresh_token


def test_token_de_renovacion_no_da_acceso():
    cliente = TestClient(app)
    refresh = create_refresh_token("alguien@prueba.co", "admin", "Alguien")
    r = cliente.get("/api/v1/dashboard", headers={"Authorization": f"Bearer {refresh}"})
    assert r.status_code == 401


def test_token_de_acceso_si_da_acceso():
    cliente = TestClient(app)
    acceso = create_access_token("alguien@prueba.co", "viewer", "Alguien")
    r = cliente.get("/api/v1/modelo/teoria", headers={"Authorization": f"Bearer {acceso}"})
    assert r.status_code == 200


def test_refresh_con_token_mal_formado_es_401():
    cliente = TestClient(app)
    for malo in ("x", "a.b", "a.b.c"):
        r = cliente.post("/api/v1/auth/refresh", json={"refresh_token": malo})
        assert r.status_code == 401, malo
