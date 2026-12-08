"""Sincronización de entidades públicas: manual y automática por vencimiento."""

from datetime import datetime, timedelta, timezone

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base
from app.models import Actor, ActorVariables
from app.services import sincronizacion as sync

ENTIDADES = [
    {"id": 1, "name": "Ministerio A", "nit": "900", "sector_name": "TIC", "xroad_status": "connected"},
    {"id": 2, "name": "Instituto B", "nit": None, "sector_name": None},
    {"id": None, "name": "Sin identificador"},
]


@pytest.fixture()
def sesiones(monkeypatch):
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(engine)
    fabrica = sessionmaker(bind=engine)
    monkeypatch.setattr(sync, "leer_catalogo", lambda: [dict(e) for e in ENTIDADES])
    monkeypatch.setattr(sync, "_ultimo_intento", {"fecha": None, "error": None})
    settings = sync.get_settings()
    monkeypatch.setattr(settings, "INTEROP_SYNC_HORAS", 24)
    monkeypatch.setattr(settings, "INTEROP_SYNC_EMAIL", "sync@example.org")
    monkeypatch.setattr(settings, "INTEROP_SYNC_PASSWORD", "x")
    return fabrica


def test_crea_y_luego_actualiza_sin_tocar_la_valoracion(sesiones):
    db = sesiones()
    r1 = sync.sincronizar(db)
    assert (r1["creados"], r1["actualizados"], r1["omitidos"]) == (2, 0, 1)

    actor = db.query(Actor).filter(Actor.entidad_origen_id == 1).one()
    actor.variables.poder = 80
    db.commit()

    r2 = sync.sincronizar(db)
    assert (r2["creados"], r2["actualizados"]) == (0, 2)
    assert db.query(Actor).count() == 2
    assert db.query(Actor).filter(Actor.entidad_origen_id == 1).one().variables.poder == 80


def test_automatica_solo_cuando_vencio_el_intervalo(sesiones):
    assert sync.sincronizar_si_corresponde(sesiones)["creados"] == 2
    # Recién sincronizado: no vuelve a hacerlo.
    assert sync.sincronizar_si_corresponde(sesiones) is None

    db = sesiones()
    db.query(Actor).update({Actor.ultima_sync: datetime.now(timezone.utc) - timedelta(hours=25)})
    db.commit()
    db.close()
    assert sync.sincronizar_si_corresponde(sesiones)["actualizados"] == 2


def test_automatica_desactivada_con_cero_horas(sesiones, monkeypatch):
    monkeypatch.setattr(sync.get_settings(), "INTEROP_SYNC_HORAS", 0)
    assert sync.sincronizar_si_corresponde(sesiones) is None
    db = sesiones()
    assert db.query(Actor).count() == 0
    assert sync.estado(db)["automatica"] is False


def test_un_fallo_no_rompe_y_queda_anotado(sesiones, monkeypatch):
    def falla():
        raise sync.ErrorSincronizacion("servicio caído")

    monkeypatch.setattr(sync, "leer_catalogo", falla)
    assert sync.sincronizar_si_corresponde(sesiones) is None
    db = sesiones()
    e = sync.estado(db)
    assert e["ultimo_error"] == "servicio caído" and e["ultima"] is None


def test_estado_informa_ultima_y_proxima(sesiones):
    sync.sincronizar_si_corresponde(sesiones)
    e = sync.estado(sesiones())
    assert e["automatica"] is True and e["cada_horas"] == 24
    ultima, proxima = datetime.fromisoformat(e["ultima"]), datetime.fromisoformat(e["proxima"])
    assert proxima - ultima == timedelta(hours=24)


def test_no_corren_dos_a_la_vez(sesiones):
    assert sync._candado.acquire(blocking=False)
    try:
        with pytest.raises(sync.SincronizacionEnCurso):
            sync.sincronizar(sesiones())
    finally:
        sync._candado.release()
