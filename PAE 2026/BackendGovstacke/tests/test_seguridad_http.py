"""Pruebas de las cabeceras de seguridad y del limite de peticiones."""

import sys
from pathlib import Path

from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app import main as app_main
from app.config import get_settings
from app.main import app


def test_cabeceras_de_seguridad_en_la_api():
    r = TestClient(app).get("/api/health")
    assert r.status_code == 200
    assert r.headers["x-content-type-options"] == "nosniff"
    assert r.headers["x-frame-options"] == "DENY"
    assert r.headers["referrer-policy"] == "no-referrer"
    assert "max-age=" in r.headers["strict-transport-security"]
    assert "default-src 'none'" in r.headers["content-security-policy"]


def test_swagger_queda_fuera_de_la_csp_estricta():
    r = TestClient(app).get("/api/docs")
    assert r.status_code == 200
    assert "content-security-policy" not in r.headers


def test_limite_de_peticiones_responde_429():
    cfg = get_settings()
    original = cfg.RATE_LIMIT_PER_MINUTE
    app_main._request_log.clear()
    cfg.RATE_LIMIT_PER_MINUTE = 2
    try:
        cliente = TestClient(app)
        codigos = [cliente.get("/api/health").status_code for _ in range(4)]
    finally:
        cfg.RATE_LIMIT_PER_MINUTE = original
        app_main._request_log.clear()
    assert codigos == [200, 200, 429, 429]
