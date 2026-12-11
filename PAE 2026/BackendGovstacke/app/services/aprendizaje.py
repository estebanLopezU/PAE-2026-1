"""Aprendizaje automático: ¿se cumplirá a tiempo este compromiso?

Un modelo de regresión logística, escrito sin librerías externas, aprende de
los compromisos ya cerrados qué rasgos acompañan a los que se cumplen a tiempo
y a los que no. Solo se activa cuando hay datos suficientes y cuando, en
validación cruzada, acierta claramente más que la línea base (predecir siempre
el resultado más común). Mientras tanto informa cuántos ejemplos faltan.

Qué cuenta como ejemplo
- Cumplido a tiempo: estado «cumplido» cerrado hasta un día después del plazo.
- No cumplido a tiempo: cumplido después del plazo, o aún abierto con el plazo vencido.
- Los cancelados y los que no tienen fecha límite no se usan.

Los rasgos se toman como estaban al crear el compromiso (valoración vigente,
interacciones y compromisos previos del actor), para no usar información
del futuro.
"""

from datetime import datetime, timedelta, timezone
from math import exp, log1p
from typing import Any, Dict, List, Optional, Tuple

from sqlalchemy.orm import Session, selectinload

from ..models import Actor, Compromiso, HistorialValoracion

MINIMO_EJEMPLOS = 30
MINIMO_POR_CLASE = 8
MARGEN_SOBRE_BASE = 0.05
UMBRAL_AVISO = 0.6

RASGOS = [
    ("prioridad", "Prioridad marcada como alta"),
    ("plazo", "Plazo más largo"),
    ("poder", "Poder del actor"),
    ("legitimidad", "Legitimidad del actor"),
    ("urgencia", "Urgencia del actor"),
    ("conflicto", "Riesgo de conflicto del actor"),
    ("interacciones", "Interacciones previas con el actor"),
    ("sin_contacto", "Tiempo sin contacto al crearlo"),
    ("incumplidos_previos", "Compromisos previos incumplidos"),
]
PRIORIDAD = {"alta": 1.0, "media": 0.5, "baja": 0.0}


def _utc(dt: Optional[datetime]) -> Optional[datetime]:
    if dt is None:
        return None
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def _inicio(c: Compromiso) -> Optional[datetime]:
    return _utc(c.fecha_compromiso) or _utc(c.created_at)


def etiqueta(c: Compromiso, ahora: datetime) -> Optional[int]:
    """1 = cumplido a tiempo, 0 = no cumplido a tiempo, None = aún no se sabe."""
    venc = _utc(c.fecha_vencimiento)
    if venc is None or c.estado == "cancelado":
        return None
    if c.estado == "cumplido":
        cierre = _utc(c.cerrado_en) or _utc(c.updated_at) or _utc(c.created_at)
        if cierre is None:
            return None
        return 1 if cierre <= venc + timedelta(days=1) else 0
    return 0 if venc < ahora else None


def _valoracion_en(actor: Actor, fotos: List[HistorialValoracion], momento: Optional[datetime]) -> Dict[str, float]:
    previas = [f for f in fotos if momento is None or (_utc(f.fecha) and _utc(f.fecha) <= momento)]
    if previas:
        f = max(previas, key=lambda x: _utc(x.fecha))
        return {"poder": f.poder, "legitimidad": f.legitimidad, "urgencia": f.urgencia, "conflicto": f.riesgo_conflicto}
    v = actor.variables
    if v is None:
        return {"poder": 0, "legitimidad": 0, "urgencia": 0, "conflicto": 0}
    return {"poder": v.poder or 0, "legitimidad": v.legitimidad or 0, "urgencia": v.urgencia or 0, "conflicto": v.riesgo_conflicto or 0}


def rasgos(c: Compromiso, actor: Actor, fotos: List[HistorialValoracion], ahora: datetime) -> List[float]:
    inicio = _inicio(c) or ahora
    venc = _utc(c.fecha_vencimiento) or inicio
    val = _valoracion_en(actor, fotos, inicio)
    contactos = [_utc(r.fecha or r.created_at) for r in actor.relacionamientos]
    previos = [x for x in contactos if x and x < inicio]
    sin_contacto = 1.0 if not previos else min(1.0, (inicio - max(previos)).days / 180)
    incumplidos = 0
    for otro in actor.compromisos:
        if otro.id == c.id or _utc(otro.fecha_vencimiento) is None or _utc(otro.fecha_vencimiento) >= inicio:
            continue
        if etiqueta(otro, inicio) == 0:
            incumplidos += 1
    return [
        PRIORIDAD.get(c.prioridad or "media", 0.5),
        max(0.0, min(365.0, (venc - inicio).days)) / 365,
        val["poder"] / 100,
        val["legitimidad"] / 100,
        val["urgencia"] / 100,
        val["conflicto"] / 100,
        min(1.0, log1p(len(previos)) / log1p(20)),
        sin_contacto,
        min(1.0, incumplidos / 3),
    ]


# ------------------------------------------------------- regresión logística

def _sigmoide(z: float) -> float:
    if z < -35:
        return 0.0
    if z > 35:
        return 1.0
    return 1 / (1 + exp(-z))


class RegresionLogistica:
    """Regresión logística con regularización L2 y descenso de gradiente."""

    def __init__(self, iteraciones: int = 600, tasa: float = 0.3, l2: float = 0.01):
        self.iteraciones, self.tasa, self.l2 = iteraciones, tasa, l2
        self.pesos: List[float] = []
        self.sesgo = 0.0
        self.medias: List[float] = []
        self.escalas: List[float] = []

    def _normalizar(self, x: List[float]) -> List[float]:
        return [(v - m) / s for v, m, s in zip(x, self.medias, self.escalas)]

    def entrenar(self, X: List[List[float]], y: List[int]) -> "RegresionLogistica":
        n, d = len(X), len(X[0])
        self.medias = [sum(f[j] for f in X) / n for j in range(d)]
        self.escalas = []
        for j in range(d):
            var = sum((f[j] - self.medias[j]) ** 2 for f in X) / n
            self.escalas.append(var ** 0.5 or 1.0)
        Xn = [self._normalizar(f) for f in X]
        self.pesos, self.sesgo = [0.0] * d, 0.0
        for _ in range(self.iteraciones):
            gw, gb = [0.0] * d, 0.0
            for f, obj in zip(Xn, y):
                err = _sigmoide(self.sesgo + sum(w * v for w, v in zip(self.pesos, f))) - obj
                gb += err
                for j in range(d):
                    gw[j] += err * f[j]
            self.sesgo -= self.tasa * gb / n
            self.pesos = [w - self.tasa * (g / n + self.l2 * w) for w, g in zip(self.pesos, gw)]
        return self

    def probabilidad(self, x: List[float]) -> float:
        f = self._normalizar(x)
        return _sigmoide(self.sesgo + sum(w * v for w, v in zip(self.pesos, f)))


def validar(X: List[List[float]], y: List[int], pliegues: int = 5) -> Tuple[float, float]:
    """Exactitud en validación cruzada y exactitud de la línea base."""
    orden = sorted(range(len(y)), key=lambda i: (y[i], i))  # reparte ambas clases entre pliegues
    grupos = [orden[k::pliegues] for k in range(pliegues)]
    aciertos = aciertos_base = total = 0
    for prueba in grupos:
        if not prueba:
            continue
        p = set(prueba)
        Xe = [X[i] for i in range(len(y)) if i not in p]
        ye = [y[i] for i in range(len(y)) if i not in p]
        if len(set(ye)) < 2:
            continue
        modelo = RegresionLogistica().entrenar(Xe, ye)
        comun = 1 if sum(ye) * 2 >= len(ye) else 0
        for i in prueba:
            aciertos += int((modelo.probabilidad(X[i]) >= 0.5) == bool(y[i]))
            aciertos_base += int(comun == y[i])
            total += 1
    if not total:
        return 0.0, 0.0
    return aciertos / total, aciertos_base / total


# ------------------------------------------------------------- estado público

def estado_modelo(db: Session, ahora: Optional[datetime] = None) -> Dict[str, Any]:
    ahora = ahora or datetime.now(timezone.utc)
    actores = (
        db.query(Actor)
        .options(selectinload(Actor.compromisos), selectinload(Actor.relacionamientos),
                 selectinload(Actor.variables), selectinload(Actor.historial))
        .filter(Actor.is_active == True)  # noqa: E712
        .all()
    )
    X, y, abiertos = [], [], []
    for a in actores:
        fotos = list(a.historial)
        for c in a.compromisos:
            et = etiqueta(c, ahora)
            if et is not None:
                X.append(rasgos(c, a, fotos, ahora))
                y.append(et)
            elif c.estado in ("pendiente", "en_progreso") and _utc(c.fecha_vencimiento):
                abiertos.append((c, a, rasgos(c, a, fotos, ahora)))

    a_tiempo, tarde = sum(y), len(y) - sum(y)
    base = {
        "objetivo": "Estimar qué compromisos abiertos tienen riesgo de no cumplirse a tiempo.",
        "algoritmo": "Regresión logística con validación cruzada de 5 pliegues",
        "ejemplos": len(y), "a_tiempo": a_tiempo, "tarde": tarde,
        "minimo": MINIMO_EJEMPLOS, "minimo_por_clase": MINIMO_POR_CLASE,
        "listo": False, "metricas": None, "factores": [], "predicciones": [],
    }
    faltan = max(0, MINIMO_EJEMPLOS - len(y))
    if faltan or min(a_tiempo, tarde) < MINIMO_POR_CLASE:
        partes = []
        if faltan:
            partes.append(f"faltan {faltan} compromisos cerrados con fecha límite")
        if a_tiempo < MINIMO_POR_CLASE:
            partes.append(f"hacen falta al menos {MINIMO_POR_CLASE} cumplidos a tiempo (hay {a_tiempo})")
        if tarde < MINIMO_POR_CLASE:
            partes.append(f"hacen falta al menos {MINIMO_POR_CLASE} que no se cumplieron a tiempo (hay {tarde})")
        base["mensaje"] = "Recolectando datos: " + "; ".join(partes) + "."
        return base

    exactitud, linea_base = validar(X, y)
    base["metricas"] = {"exactitud": round(exactitud, 3), "linea_base": round(linea_base, 3)}
    if exactitud < linea_base + MARGEN_SOBRE_BASE:
        base["mensaje"] = (
            f"Con los datos actuales el modelo acierta {exactitud:.0%}, sin superar con claridad "
            f"a la línea base ({linea_base:.0%}). No se usa hasta que mejore."
        )
        return base

    modelo = RegresionLogistica().entrenar(X, y)
    base["listo"] = True
    base["mensaje"] = (
        f"Activo: acierta {exactitud:.0%} en validación cruzada frente a {linea_base:.0%} de la línea base, "
        f"con {len(y)} compromisos."
    )
    # Peso positivo = favorece cumplir a tiempo.
    base["factores"] = sorted(
        [{"rasgo": clave, "nombre": nombre, "peso": round(w, 3)} for (clave, nombre), w in zip(RASGOS, modelo.pesos)],
        key=lambda f: abs(f["peso"]), reverse=True,
    )[:5]
    preds = []
    for c, a, x in abiertos:
        riesgo = 1 - modelo.probabilidad(x)
        preds.append({
            "compromiso_id": c.id, "actor_id": a.id, "actor_nombre": a.nombre, "titulo": c.titulo,
            "vence": _utc(c.fecha_vencimiento).isoformat(), "probabilidad_incumplir": round(riesgo, 3),
        })
    preds.sort(key=lambda p: p["probabilidad_incumplir"], reverse=True)
    base["predicciones"] = preds
    return base
