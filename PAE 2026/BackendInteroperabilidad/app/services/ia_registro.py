"""Lo que el analisis con IA guarda en la base: historial mensual de la red,
registro de entrenamientos, seguimiento de recomendaciones y textos redactados."""

import json
from typing import Any, Dict, List, Optional

from sqlalchemy.orm import Session

from ..models.ia import EntrenamientoModelo, HistorialRed, SeguimientoAccion, VozEntidad

ESTADOS_SEGUIMIENTO = ("pendiente", "en_curso", "cumplida")
CAIDA_ALERTA = 5.0  # puntos de exactitud


def _fila_historial(h: HistorialRed) -> Dict[str, Any]:
    return {
        "periodo": h.periodo, "entidades": h.entidades, "conectadas": h.conectadas,
        "en_proceso": h.en_proceso, "servicios_activos": h.servicios_activos,
        "madurez_promedio": h.madurez_promedio, "calidad_datos": h.calidad_datos,
    }


def leer_historial(db: Session) -> List[Dict[str, Any]]:
    return [_fila_historial(h) for h in db.query(HistorialRed).order_by(HistorialRed.periodo)]


def guardar_foto(db: Session, actual: Dict[str, Any]) -> None:
    """Crea o actualiza la foto del mes en curso. Los meses anteriores no se tocan."""
    try:
        foto = db.query(HistorialRed).filter(HistorialRed.periodo == actual["periodo"]).first()
        if foto is None:
            foto = HistorialRed(periodo=actual["periodo"])
            db.add(foto)
        elif all(getattr(foto, k) == v for k, v in actual.items()):
            return
        for clave, valor in actual.items():
            setattr(foto, clave, valor)
        db.commit()
    except Exception:
        db.rollback()


def _fila_entrenamiento(e: EntrenamientoModelo) -> Dict[str, Any]:
    return {
        "fecha": e.fecha.isoformat() if e.fecha else None, "lanzado_por": e.lanzado_por, "motivo": e.motivo,
        "entrenado": e.entrenado, "algoritmo": e.algoritmo, "muestras": e.muestras,
        "exactitud": e.exactitud, "linea_base": e.linea_base, "auc": e.auc,
    }


def registrar_entrenamiento(db: Session, modelo: Dict[str, Any], usuario: Optional[str] = None) -> None:
    """Anota el entrenamiento si lo pidio una persona o si los datos cambiaron."""
    try:
        ultimo = db.query(EntrenamientoModelo).order_by(EntrenamientoModelo.id.desc()).first()
        if usuario is None and ultimo is not None and ultimo.firma_datos == modelo.get("firma"):
            return
        db.add(EntrenamientoModelo(
            lanzado_por=usuario or "Automático",
            motivo="manual" if usuario else "datos nuevos",
            firma_datos=modelo.get("firma") or "",
            entrenado=bool(modelo.get("entrenado")),
            algoritmo=modelo.get("algoritmo"),
            muestras=modelo.get("muestras") or 0,
            conectadas=modelo.get("conectadas") or 0,
            exactitud=modelo.get("exactitud"),
            exactitud_balanceada=modelo.get("exactitud_balanceada"),
            auc=modelo.get("auc"),
            linea_base=modelo.get("linea_base"),
            factores=json.dumps(modelo.get("factores") or [], ensure_ascii=False),
        ))
        db.commit()
    except Exception:
        db.rollback()


def entrenamientos(db: Session, cuantos: int = 8) -> Dict[str, Any]:
    """Ultimos entrenamientos y una alerta si la exactitud cayo frente al anterior."""
    filas = db.query(EntrenamientoModelo).order_by(EntrenamientoModelo.id.desc()).limit(cuantos).all()
    validos = [f for f in filas if f.entrenado and f.exactitud is not None]
    alerta = None
    if len(validos) >= 2 and validos[0].exactitud < validos[1].exactitud - CAIDA_ALERTA:
        alerta = (
            f"La exactitud bajó de {validos[1].exactitud:.1f} % a {validos[0].exactitud:.1f} % en el último "
            "entrenamiento. Revise si los datos nuevos son correctos antes de usar las predicciones."
        )
    return {"registro": [_fila_entrenamiento(f) for f in filas], "alerta": alerta}


def seguimiento_de(db: Session, entity_id: int) -> Dict[str, Dict[str, Any]]:
    return {
        s.clave: {
            "estado": s.estado, "nota": s.nota, "actualizado_por": s.actualizado_por,
            "actualizado_en": s.actualizado_en.isoformat() if s.actualizado_en else None,
        }
        for s in db.query(SeguimientoAccion).filter(SeguimientoAccion.entity_id == entity_id)
    }


def guardar_seguimiento(db: Session, entity_id: int, clave: str, estado: str, nota: Optional[str], usuario: str):
    registro = (
        db.query(SeguimientoAccion)
        .filter(SeguimientoAccion.entity_id == entity_id, SeguimientoAccion.clave == clave)
        .first()
    )
    if registro is None:
        registro = SeguimientoAccion(entity_id=entity_id, clave=clave)
        db.add(registro)
    registro.estado = estado
    registro.nota = (nota or "").strip()[:500] or None
    registro.actualizado_por = usuario
    db.commit()
    return seguimiento_de(db, entity_id)[clave]


def resumen_seguimiento(db: Session) -> Dict[str, int]:
    cuenta = {estado: 0 for estado in ESTADOS_SEGUIMIENTO}
    for registro in db.query(SeguimientoAccion):
        if registro.estado in cuenta:
            cuenta[registro.estado] += 1
    return cuenta


def voz_guardada(db: Session, entity_id: int, firma: str) -> Optional[VozEntidad]:
    voz = db.query(VozEntidad).filter(VozEntidad.entity_id == entity_id).first()
    return voz if voz is not None and voz.firma_datos == firma else None


def guardar_voz(db: Session, entity_id: int, firma: str, texto: str, modelo: Optional[str]) -> None:
    try:
        voz = db.query(VozEntidad).filter(VozEntidad.entity_id == entity_id).first()
        if voz is None:
            voz = VozEntidad(entity_id=entity_id)
            db.add(voz)
        voz.firma_datos, voz.texto, voz.modelo = firma, texto, modelo
        db.commit()
    except Exception:
        db.rollback()
