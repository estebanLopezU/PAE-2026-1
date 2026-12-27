"""Pruebas del cuestionario de validación de la plataforma."""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.cuestionario import validacion as val
from app.database import Base, get_db
from app.main import app
from app.security import get_current_user

ADMIN = {"email": "admin@prueba.co", "role": "admin", "name": "Admin"}


def lector(n):
    return {"email": f"lector{n}@prueba.co", "role": "viewer", "name": f"Lector {n}"}


def respuestas(criterios=4, sus_impar=4, sus_par=2):
    r = {c: criterios for c in val.CLAVES_CRITERIOS}
    for n, c in enumerate(val.CLAVES_SUS, start=1):
        r[c] = sus_impar if n % 2 else sus_par
    return r


@pytest.fixture()
def api():
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(bind=engine)
    Sesion = sessionmaker(bind=engine)

    def _db():
        s = Sesion()
        try:
            yield s
        finally:
            s.close()

    usuario = {"actual": lector(1)}
    app.dependency_overrides[get_db] = _db
    app.dependency_overrides[get_current_user] = lambda: usuario["actual"]
    cliente = TestClient(app)
    cliente.como = lambda u: usuario.__setitem__("actual", u)
    yield cliente
    app.dependency_overrides.clear()


def test_puntajes_del_instrumento():
    r = respuestas()
    assert val.puntaje_criterio(r, val.CRITERIOS[0]) == 75.0  # (4-1)/4
    assert val.puntaje_sus(r) == 75.0  # 5 impares x3 + 5 pares x3 = 30 x 2,5
    assert val.puntaje_sus(respuestas(sus_impar=5, sus_par=1)) == 100.0
    assert val.lectura_sus(68) == "Aceptable (sobre el promedio)"
    assert val.lectura_sus(50) == "Deficiente"


def test_el_usuario_responde_y_edita_su_unica_validacion(api):
    assert api.get("/api/v1/validacion/mia").json() is None
    cuerpo = {"perfil": "estudiante", "respuestas": respuestas(), "comentario": "Muy clara", "consentimiento": True}
    r = api.put("/api/v1/validacion/mia", json=cuerpo)
    assert r.status_code == 200 and r.json()["sus"] == 75.0
    cuerpo["respuestas"] = respuestas(criterios=5)
    assert api.put("/api/v1/validacion/mia", json=cuerpo).json()["criterios"]["utilidad"] == 100.0
    assert api.get("/api/v1/validacion/resultados").json()["respuestas"] == 1


def test_exige_todas_las_respuestas_y_el_consentimiento(api):
    incompleto = respuestas()
    incompleto.pop("s10")
    assert api.put("/api/v1/validacion/mia", json={"perfil": "estudiante", "respuestas": incompleto,
                                                   "consentimiento": True}).status_code == 422
    assert api.put("/api/v1/validacion/mia", json={"perfil": "estudiante", "respuestas": respuestas(),
                                                   "consentimiento": False}).status_code == 422
    fuera = respuestas()
    fuera["u1"] = 7
    assert api.put("/api/v1/validacion/mia", json={"perfil": "estudiante", "respuestas": fuera,
                                                   "consentimiento": True}).status_code == 422


def test_resultados_agregados_y_privacidad(api):
    for n, perfil in [(1, "estudiante"), (2, "docente")]:
        api.como(lector(n))
        api.put("/api/v1/validacion/mia", json={"perfil": perfil, "respuestas": respuestas(criterios=n + 2),
                                                "comentario": f"comentario {n}", "consentimiento": True})
    datos = api.get("/api/v1/validacion/resultados").json()
    assert datos["respuestas"] == 2
    assert next(c for c in datos["criterios"] if c["clave"] == "claridad")["puntaje"] == 62.5  # (50+75)/2
    assert datos["perfiles"] is None  # menos de 3 respuestas: no se desglosa
    assert datos["comentarios"] is None  # el usuario no ve comentarios
    assert api.get("/api/v1/validacion/admin/respuestas").status_code == 403
    api.como(lector(3))
    api.put("/api/v1/validacion/mia", json={"perfil": "estudiante", "respuestas": respuestas(), "consentimiento": True})
    api.como(ADMIN)
    datos = api.get("/api/v1/validacion/resultados").json()
    assert datos["perfiles"][0] == {"perfil": "Estudiante", "respuestas": 2}
    assert datos["comentarios"] == ["comentario 1", "comentario 2"]
    assert len(api.get("/api/v1/validacion/admin/respuestas").json()["items"]) == 3


def test_cada_quien_puede_borrar_su_validacion(api):
    cuerpo = {"perfil": "docente", "respuestas": respuestas(), "consentimiento": True}
    api.put("/api/v1/validacion/mia", json=cuerpo)
    api.como(lector(2))
    api.put("/api/v1/validacion/mia", json=cuerpo)
    assert api.delete("/api/v1/validacion/mia").status_code == 204
    assert api.get("/api/v1/validacion/mia").json() is None
    assert api.get("/api/v1/validacion/resultados").json()["respuestas"] == 1  # la del lector 1 sigue
