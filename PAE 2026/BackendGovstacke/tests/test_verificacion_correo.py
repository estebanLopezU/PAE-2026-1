"""Responder el cuestionario sin cuenta: código al correo y «No soy un robot»."""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.config import get_settings
from app.database import Base, get_db
from app.main import app
from app.models import Actor
from app.security import get_current_user
from app.services import verificacion_correo as vc

from test_encuestas import _encuesta

VISITANTE = {"email": "visitante-abc123", "role": "publico", "name": "Visitante"}
CORREO = "ana.perez@correo.co"


@pytest.fixture()
def api(monkeypatch):
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(bind=engine)
    Sesion = sessionmaker(bind=engine)
    db = Sesion()
    actor = Actor(nombre="Presidencia de la República", tipo="entidad_publica")
    db.add(actor)
    db.commit()
    actor_id = actor.id
    db.close()

    def _db():
        s = Sesion()
        try:
            yield s
        finally:
            s.close()

    s = get_settings()
    monkeypatch.setattr(s, "SMTP_HOST", "")
    monkeypatch.setattr(s, "VERIFICACION_CODIGO_EN_CONSOLA", True)
    monkeypatch.setattr(s, "RECAPTCHA_SITE_KEY", "")
    monkeypatch.setattr(s, "RECAPTCHA_SECRET_KEY", "")
    codigos = iter([123456, 654321, 111111, 222222])
    monkeypatch.setattr(vc.secrets, "randbelow", lambda n: next(codigos))

    app.dependency_overrides[get_db] = _db
    app.dependency_overrides[get_current_user] = lambda: VISITANTE
    cliente = TestClient(app)
    cliente.actor_id = actor_id
    cliente.sesion = Sesion
    yield cliente
    app.dependency_overrides.clear()


def _verificar(api, email=CORREO, codigo="123456"):
    assert api.post("/api/v1/encuestas/verificacion/solicitar", json={"email": email}).status_code == 200
    r = api.post("/api/v1/encuestas/verificacion/confirmar", json={"email": email, "codigo": codigo})
    assert r.status_code == 200, r.text
    return {"X-Correo-Verificado": r.json()["constancia"]}


def test_sin_verificar_no_responde_y_no_ve_encuestas(api):
    r = api.post("/api/v1/encuestas", json=_encuesta(api.actor_id))
    assert r.status_code == 403 and "Verifica tu correo" in r.json()["detail"]
    assert api.get("/api/v1/encuestas/mias").json() == {"items": [], "verificar": True}


def test_con_el_codigo_responde_ve_y_borra_su_encuesta(api):
    h = _verificar(api)
    r = api.post("/api/v1/encuestas", json=_encuesta(api.actor_id), headers=h)
    assert r.status_code == 201, r.text
    eid = r.json()["id"]
    mias = api.get("/api/v1/encuestas/mias", headers=h).json()["items"]
    assert [m["id"] for m in mias] == [eid] and mias[0]["usuario_email"] == CORREO

    # Otra persona, con otro correo verificado, no la ve ni la borra.
    otro = _verificar(api, "luis@correo.co", "654321")
    assert api.get(f"/api/v1/encuestas/{eid}", headers=otro).status_code == 403
    assert api.delete(f"/api/v1/encuestas/{eid}", headers=otro).status_code == 403
    assert api.delete(f"/api/v1/encuestas/{eid}", headers=h).status_code == 204


def test_el_correo_del_formulario_debe_ser_el_verificado(api):
    h = _verificar(api)
    r = api.post("/api/v1/encuestas", json=_encuesta(api.actor_id, email="otra@correo.co"), headers=h)
    assert r.status_code == 422 and "mismo que verificaste" in r.json()["detail"]


def test_codigo_equivocado_cuenta_intentos_y_no_se_reutiliza(api):
    api.post("/api/v1/encuestas/verificacion/solicitar", json={"email": CORREO})
    mal = api.post("/api/v1/encuestas/verificacion/confirmar", json={"email": CORREO, "codigo": "000000"})
    assert mal.status_code == 422 and "4 intentos" in mal.json()["detail"]
    bien = api.post("/api/v1/encuestas/verificacion/confirmar", json={"email": CORREO, "codigo": "123456"})
    assert bien.status_code == 200
    otra_vez = api.post("/api/v1/encuestas/verificacion/confirmar", json={"email": CORREO, "codigo": "123456"})
    assert otra_vez.status_code == 422


def test_no_se_piden_codigos_seguidos(api):
    assert api.post("/api/v1/encuestas/verificacion/solicitar", json={"email": CORREO}).status_code == 200
    r = api.post("/api/v1/encuestas/verificacion/solicitar", json={"email": CORREO})
    assert r.status_code == 429


def test_la_constancia_no_sirve_para_entrar(api):
    h = _verificar(api)
    app.dependency_overrides.pop(get_current_user)
    r = api.get("/api/v1/actors", headers={"Authorization": f"Bearer {h['X-Correo-Verificado']}"})
    assert r.status_code == 401


def test_constancia_falsa_no_vale(api):
    r = api.post("/api/v1/encuestas", json=_encuesta(api.actor_id), headers={"X-Correo-Verificado": "inventada"})
    assert r.status_code == 403


def test_sin_correo_configurado_lo_dice(api, monkeypatch):
    monkeypatch.setattr(get_settings(), "VERIFICACION_CODIGO_EN_CONSOLA", False)
    r = api.post("/api/v1/encuestas/verificacion/solicitar", json={"email": CORREO})
    assert r.status_code == 503
    assert api.get("/api/v1/encuestas/instrumento").json()["verificacion"]["disponible"] is False


def test_no_soy_un_robot_se_comprueba_con_google(api, monkeypatch):
    s = get_settings()
    monkeypatch.setattr(s, "RECAPTCHA_SITE_KEY", "clave-sitio")
    monkeypatch.setattr(s, "RECAPTCHA_SECRET_KEY", "clave-secreta")
    assert api.get("/api/v1/encuestas/instrumento").json()["verificacion"]["recaptcha_site_key"] == "clave-sitio"

    sin_marcar = api.post("/api/v1/encuestas/verificacion/solicitar", json={"email": CORREO})
    assert sin_marcar.status_code == 422 and "No soy un robot" in sin_marcar.json()["detail"]

    respuestas = {"buena": True, "mala": False}
    enviados = []

    class Resp:
        def __init__(self, ok):
            self.ok = ok

        def json(self):
            return {"success": self.ok}

    def falso_post(url, data, timeout):
        enviados.append(data)
        return Resp(respuestas[data["response"]])

    monkeypatch.setattr(vc.httpx, "post", falso_post)
    assert api.post("/api/v1/encuestas/verificacion/solicitar", json={"email": CORREO, "recaptcha": "mala"}).status_code == 422
    assert api.post("/api/v1/encuestas/verificacion/solicitar", json={"email": CORREO, "recaptcha": "buena"}).status_code == 200
    assert enviados[-1]["secret"] == "clave-secreta"
