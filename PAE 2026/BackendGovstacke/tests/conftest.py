"""Configuracion comun de las pruebas."""

import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app import main as app_main  # noqa: E402


@pytest.fixture(autouse=True)
def limite_de_peticiones_limpio():
    """Cada prueba empieza con el contador del limite de peticiones en cero.

    Todas las peticiones del TestClient llegan desde la misma IP: sin esto, al
    sumar pruebas las ultimas reciben 429 por las peticiones de las anteriores.
    """
    app_main._request_log.clear()
    yield
    app_main._request_log.clear()
