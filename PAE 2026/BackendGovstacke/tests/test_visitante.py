"""Entrada libre (rol «publico»): consulta sin cuenta, como en Interoperabilidad."""

from fastapi.testclient import TestClient

from app.main import app
from app.security import decode_token

cliente = TestClient(app)


def _visitante():
    r = cliente.post("/api/v1/auth/visitante")
    assert r.status_code == 200
    return r.json()


def test_entrada_libre_da_rol_publico_sin_datos_personales():
    d = _visitante()
    assert d["user"] == {"email": None, "name": "Visitante", "role": "publico"}
    assert "refresh_token" not in d
    datos = decode_token(d["access_token"])
    assert datos["role"] == "publico" and datos["sub"].startswith("visitante-")


def test_el_visitante_consulta_pero_no_modifica():
    h = {"Authorization": f"Bearer {_visitante()['access_token']}"}
    assert cliente.get("/api/v1/actors", headers=h).status_code == 200
    # Lo que solo hace el administrador
    assert cliente.post("/api/v1/actors", json={"nombre": "X", "tipo": "otro"}, headers=h).status_code == 403
    # Lo que se guarda a nombre de una persona pide cuenta
    r = cliente.put("/api/v1/validacion/mia", json={}, headers=h)
    assert r.status_code == 403 and "cuenta" in r.json()["detail"]
    assert cliente.delete("/api/v1/validacion/mia", headers=h).status_code == 403
    assert cliente.post("/api/v1/encuestas", json={}, headers=h).status_code == 403
    assert cliente.delete("/api/v1/encuestas/1", headers=h).status_code == 403


def test_se_puede_desactivar(monkeypatch):
    from app.config import get_settings
    monkeypatch.setattr(get_settings(), "ACCESO_PUBLICO", False)
    assert cliente.post("/api/v1/auth/visitante").status_code == 403
