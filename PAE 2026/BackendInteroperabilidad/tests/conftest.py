"""Configuracion comun de las pruebas."""
import os

# Las pruebas nunca consultan las fuentes oficiales en internet por su cuenta.
os.environ.setdefault("FUENTES_SYNC_HORAS", "0")

import pytest


@pytest.fixture(autouse=True)
def _nit_oficial_simulado(request, monkeypatch):
    """Al registrar una entidad se confirma el NIT en internet; en las pruebas se simula
    (salvo en las que prueban esa verificación, marcadas con @pytest.mark.verificacion_real)."""
    if request.node.get_closest_marker("verificacion_real"):
        return
    from app.services import fuentes_oficiales
    monkeypatch.setattr(fuentes_oficiales, "verificar_nit",
                        lambda nit: {"nombre": "ENTIDAD DE PRUEBA", "fuente": "ITA - Procuraduría"})


def pytest_configure(config):
    config.addinivalue_line("markers", "verificacion_real: usa la verificación de NIT sin simular")
