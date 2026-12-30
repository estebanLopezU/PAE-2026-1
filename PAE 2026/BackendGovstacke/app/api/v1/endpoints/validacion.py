"""Validación de la plataforma por quienes la usan (objetivo específico 4 del PAE).

Cualquier usuario con sesión (rol usuario o administrador) puede responder y
editar su propia validación: es, junto con el cuestionario de stakeholders, la
única escritura permitida al rol usuario. Los resultados son agregados; los
comentarios libres solo los ve el administrador, y el desglose por perfil solo
se muestra con al menos ``MUESTRA_MINIMA`` respuestas para que nadie sea
reconocible.
"""
import json
from collections import Counter
from datetime import datetime, timezone
from typing import Dict, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, field_validator
from sqlalchemy.orm import Session

from ....cuestionario import validacion as val
from ....database import get_db
from ....models import ValidacionPlataforma
from ....security import get_current_user, require_cuenta, require_admin

router = APIRouter()

MUESTRA_MINIMA = 3
PERFILES = {p["valor"] for p in val.PERFILES}


class ValidacionEntrada(BaseModel):
    perfil: str
    respuestas: Dict[str, int]
    comentario: Optional[str] = Field(default=None, max_length=2000)
    consentimiento: bool

    @field_validator("perfil")
    @classmethod
    def _perfil(cls, v):
        if v not in PERFILES:
            raise ValueError("Perfil no válido")
        return v

    @field_validator("respuestas")
    @classmethod
    def _respuestas(cls, v):
        faltan = [c for c in val.CLAVES_CRITERIOS + val.CLAVES_SUS if c not in v]
        if faltan:
            raise ValueError(f"Faltan respuestas: {', '.join(faltan)}")
        if any(not 1 <= v[c] <= 5 for c in val.CLAVES_CRITERIOS + val.CLAVES_SUS):
            raise ValueError("Cada respuesta va de 1 a 5")
        return {c: v[c] for c in val.CLAVES_CRITERIOS + val.CLAVES_SUS}


def _puntajes(respuestas: Dict[str, int]) -> Dict:
    criterios = {c["clave"]: val.puntaje_criterio(respuestas, c) for c in val.CRITERIOS}
    sus = val.puntaje_sus(respuestas)
    return {"criterios": criterios, "sus": sus, "lectura_sus": val.lectura_sus(sus)}


def _salida(v: ValidacionPlataforma) -> Dict:
    respuestas = json.loads(v.respuestas)
    return {
        "perfil": v.perfil,
        "respuestas": respuestas,
        "comentario": v.comentario,
        "creado_en": v.creado_en.isoformat() if v.creado_en else None,
        "actualizado_en": v.actualizado_en.isoformat() if v.actualizado_en else None,
        **_puntajes(respuestas),
    }


@router.get("/instrumento")
def instrumento(_=Depends(get_current_user)):
    """Afirmaciones, escala y perfiles del cuestionario."""
    return val.instrumento()


@router.get("/mia")
def mi_validacion(db: Session = Depends(get_db), usuario=Depends(get_current_user)):
    """La validación de la cuenta con sesión, o null si aún no ha respondido."""
    v = db.query(ValidacionPlataforma).filter(ValidacionPlataforma.usuario_email == usuario["email"]).first()
    return _salida(v) if v else None


@router.put("/mia")
def guardar_validacion(entrada: ValidacionEntrada, db: Session = Depends(get_db), usuario=Depends(require_cuenta)):
    """Crea o actualiza la validación de la cuenta con sesión."""
    if not entrada.consentimiento:
        raise HTTPException(status_code=422, detail="Debes autorizar el uso de tus respuestas.")
    v = db.query(ValidacionPlataforma).filter(ValidacionPlataforma.usuario_email == usuario["email"]).first()
    if v is None:
        v = ValidacionPlataforma(usuario_email=usuario["email"])
        db.add(v)
    else:
        v.actualizado_en = datetime.now(timezone.utc)
    v.perfil = entrada.perfil
    v.respuestas = json.dumps(entrada.respuestas)
    v.comentario = (entrada.comentario or "").strip() or None
    v.consentimiento = True
    db.commit()
    db.refresh(v)
    return _salida(v)


@router.delete("/mia", status_code=204)
def borrar_validacion(db: Session = Depends(get_db), usuario=Depends(require_cuenta)):
    """Derecho de supresión: la cuenta con sesión borra su validación."""
    db.query(ValidacionPlataforma).filter(ValidacionPlataforma.usuario_email == usuario["email"]).delete()
    db.commit()


def resumen(db: Session, incluir_comentarios: bool) -> Dict:
    filas = db.query(ValidacionPlataforma).order_by(ValidacionPlataforma.creado_en).all()
    n = len(filas)
    salida = {"respuestas": n, "muestra_minima": MUESTRA_MINIMA, "criterios": [], "sus": None,
              "items": [], "perfiles": None, "comentarios": None}
    if not n:
        return salida
    todas = [json.loads(f.respuestas) for f in filas]
    puntajes = [_puntajes(r) for r in todas]
    for c in val.CRITERIOS:
        valores = [p["criterios"][c["clave"]] for p in puntajes]
        salida["criterios"].append({"clave": c["clave"], "nombre": c["nombre"],
                                    "puntaje": round(sum(valores) / n, 1)})
    sus = round(sum(p["sus"] for p in puntajes) / n, 1)
    salida["sus"] = {"puntaje": sus, "lectura": val.lectura_sus(sus)}
    for item in [i for c in val.CRITERIOS for i in c["items"]] + val.SUS:
        valores = [r[item["clave"]] for r in todas]
        salida["items"].append({"clave": item["clave"], "texto": item["texto"],
                                "promedio": round(sum(valores) / n, 2),
                                "distribucion": {str(k): valores.count(k) for k in range(1, 6)}})
    if n >= MUESTRA_MINIMA:
        etiquetas = {p["valor"]: p["etiqueta"] for p in val.PERFILES}
        salida["perfiles"] = [{"perfil": etiquetas.get(k, k), "respuestas": c}
                              for k, c in Counter(f.perfil for f in filas).most_common()]
    if incluir_comentarios:
        salida["comentarios"] = [f.comentario for f in filas if f.comentario]
    return salida


@router.get("/resultados")
def resultados(db: Session = Depends(get_db), usuario=Depends(get_current_user)):
    """Resultados agregados. Los comentarios libres solo los ve el administrador."""
    return resumen(db, incluir_comentarios=usuario.get("role") == "admin")


@router.get("/admin/respuestas")
def respuestas_admin(db: Session = Depends(get_db), _=Depends(require_admin)):
    """Cada respuesta con su cuenta, para el informe del piloto (solo administrador)."""
    filas = db.query(ValidacionPlataforma).order_by(ValidacionPlataforma.creado_en).all()
    return {"items": [{"usuario_email": f.usuario_email, **_salida(f)} for f in filas]}
