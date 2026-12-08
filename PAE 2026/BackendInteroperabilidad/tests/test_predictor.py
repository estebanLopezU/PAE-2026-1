"""Pruebas del predictor de vinculacion y de las recomendaciones por entidad."""

import sys
from pathlib import Path
from types import SimpleNamespace

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.services import predictor
from app.services.madurez_automatica import calcular_madurez


def _servicio(estado="active", protocolo="REST", categoria="Consulta"):
    return SimpleNamespace(status=estado, protocol=protocolo, category=categoria, last_test_date=None,
                           endpoint_url="https://x", semantic_standard=None, data_standard=None,
                           documentation_url=None, description=None, security_standard=None)


def _entidad(i, estado, servicios, sector=1):
    return SimpleNamespace(id=i, name=f"Entidad {i}", sector_id=sector, sector=SimpleNamespace(name=f"Sector {sector}"),
                           department="Bogotá", xroad_status=estado, xroad_member_code=None, cio_name=None,
                           cio_email=None, cio_phone=None, website=None, email=None, phone=None,
                           services=[_servicio() for _ in range(servicios)])


def _red():
    """30 conectadas con servicios y 20 en proceso casi sin servicios."""
    conectadas = [_entidad(i, "connected", 2 + i % 3, sector=1 + i % 3) for i in range(1, 31)]
    pendientes = [_entidad(i, "pending", i % 2, sector=4 + i % 2) for i in range(31, 51)]
    return conectadas + pendientes


def test_el_modelo_no_usa_el_estado_como_rasgo():
    claves = {c for c, _ in predictor.VARIABLES}
    assert not any("estado" in c or "status" in c for c in claves)
    fila = predictor.construir_filas([_entidad(1, "connected", 2)])[0]
    assert set(fila["valores"]) == claves


def test_pares_conectados_no_cuenta_a_la_propia_entidad():
    filas = predictor.construir_filas([_entidad(1, "connected", 1), _entidad(2, "pending", 1)])
    assert filas[0]["valores"]["pares_conectados"] == 0.0
    assert filas[1]["valores"]["pares_conectados"] == 100.0


def test_entrena_y_supera_la_linea_base_cuando_hay_senal():
    modelo = predictor.entrenar(predictor.construir_filas(_red()))
    assert modelo["entrenado"]
    assert modelo["muestras"] == 50 and modelo["linea_base"] == 60.0
    assert modelo["exactitud"] > modelo["linea_base"]
    assert abs(sum(f["peso"] for f in modelo["factores"]) - 100) < 1
    assert all(0 <= p <= 1 for p in modelo["probabilidades"].values())


def test_con_pocos_datos_explica_por_que_no_entrena():
    modelo = predictor.entrenar(predictor.construir_filas([_entidad(i, "connected", 1) for i in range(5)]))
    assert modelo["entrenado"] is False and "Hacen falta" in modelo["motivo"]


def test_la_ganancia_de_cada_accion_coincide_con_la_formula():
    entidad = _entidad(1, "pending", 2)
    mejora = predictor.acciones_de_mejora(entidad, entidad.services)
    ganancias = [a["ganancia"] for a in mejora["acciones"]]
    assert ganancias == sorted(ganancias, reverse=True)
    # Cumplir todo lleva la estimacion a 100.
    assert abs(mejora["estimacion"]["puntaje"] + sum(ganancias) - 100) < 1
    assert mejora["estimacion"]["puntaje"] == calcular_madurez(entidad, entidad.services)["overall_score"]
    assert all(a["detalle"] and a["lineamientos"] for a in mejora["acciones"])


def test_panorama_y_perfil_solo_con_datos_reales():
    red = _red()
    panorama = predictor.panorama(red, {})
    assert panorama["resumen"] == {"entidades": 50, "conectadas": 30, "en_proceso": 20, "conexion": 60.0,
                                   "madurez_promedio": None, "evaluadas": 0}
    puntos = panorama["proyeccion"]["puntos"]
    assert puntos[0]["probable"] == 60.0
    for a, b in zip(puntos, puntos[1:]):
        assert a["probable"] <= b["probable"]
    assert all(p["conservador"] <= p["probable"] <= p["optimista"] for p in puntos)
    assert len(panorama["candidatas"]) == 20
    assert "probabilidades" not in panorama["modelo"]

    perfil = predictor.perfil(red[-1], red, {})
    assert perfil["voz"].startswith("Soy Entidad 50")
    assert perfil["estado"] == "pending" and perfil["probabilidad"] is not None
    assert len(perfil["parecidas"]) == 3
