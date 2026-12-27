"""Cuestionario de validación de la plataforma (objetivo específico 4 del PAE).

El documento del PAE pide validar el prototipo «evaluando utilidad, claridad,
trazabilidad y valor para la toma de decisiones». Cada criterio tiene dos
afirmaciones en escala de 1 (muy en desacuerdo) a 5 (muy de acuerdo). Además
se aplica la Escala de Usabilidad del Sistema (SUS, Brooke 1996), el
instrumento estándar para medir usabilidad, con sus diez ítems traducidos.
"""
from typing import Dict, List

ESCALA = [
    {"valor": 1, "etiqueta": "Muy en desacuerdo"},
    {"valor": 2, "etiqueta": "En desacuerdo"},
    {"valor": 3, "etiqueta": "Ni de acuerdo ni en desacuerdo"},
    {"valor": 4, "etiqueta": "De acuerdo"},
    {"valor": 5, "etiqueta": "Muy de acuerdo"},
]

CRITERIOS: List[Dict] = [
    {"clave": "utilidad", "nombre": "Utilidad", "items": [
        {"clave": "u1", "texto": "La plataforma sirve para identificar, clasificar y priorizar los grupos de interés de una entidad pública."},
        {"clave": "u2", "texto": "Usaría esta plataforma (o recomendaría usarla) en el trabajo de una entidad pública."},
    ]},
    {"clave": "claridad", "nombre": "Claridad", "items": [
        {"clave": "c1", "texto": "Entiendo qué muestra cada sección y de dónde salen sus datos."},
        {"clave": "c2", "texto": "Las guías, los videos y el panel «¿Preguntas?» me ayudaron a usarla."},
    ]},
    {"clave": "trazabilidad", "nombre": "Trazabilidad", "items": [
        {"clave": "t1", "texto": "Puedo seguir la historia de un actor: sus valoraciones, compromisos e interacciones."},
        {"clave": "t2", "texto": "Queda claro quién registró cada dato y cuándo."},
    ]},
    {"clave": "valor", "nombre": "Valor para la toma de decisiones", "items": [
        {"clave": "v1", "texto": "Las alertas y la bandeja «Qué atender hoy» me indican qué atender primero."},
        {"clave": "v2", "texto": "Los reportes, la clasificación y el protocolo apoyan decisiones concretas sobre cada actor."},
    ]},
]

# SUS: los ítems impares son positivos y los pares negativos.
SUS: List[Dict] = [
    {"clave": "s1", "texto": "Creo que me gustaría usar esta plataforma con frecuencia."},
    {"clave": "s2", "texto": "La plataforma me pareció innecesariamente compleja."},
    {"clave": "s3", "texto": "Me pareció fácil de usar."},
    {"clave": "s4", "texto": "Creo que necesitaría el apoyo de un técnico para poder usarla."},
    {"clave": "s5", "texto": "Las distintas funciones de la plataforma están bien integradas."},
    {"clave": "s6", "texto": "Encontré demasiadas inconsistencias en la plataforma."},
    {"clave": "s7", "texto": "Imagino que la mayoría de las personas aprendería a usarla muy rápido."},
    {"clave": "s8", "texto": "La plataforma me pareció muy engorrosa de usar."},
    {"clave": "s9", "texto": "Me sentí muy seguro(a) usando la plataforma."},
    {"clave": "s10", "texto": "Necesité aprender muchas cosas antes de poder usarla."},
]

PERFILES = [
    {"valor": "estudiante", "etiqueta": "Estudiante"},
    {"valor": "docente", "etiqueta": "Docente o investigador(a)"},
    {"valor": "servidor_publico", "etiqueta": "Servidor(a) público(a)"},
    {"valor": "contratista", "etiqueta": "Contratista o consultor(a)"},
    {"valor": "ciudadania", "etiqueta": "Ciudadano(a) u organización social"},
    {"valor": "otro", "etiqueta": "Otro"},
]

CLAVES_CRITERIOS = [i["clave"] for c in CRITERIOS for i in c["items"]]
CLAVES_SUS = [i["clave"] for i in SUS]


def puntaje_criterio(respuestas: Dict[str, int], criterio: Dict) -> float:
    """Promedio de los ítems del criterio llevado a 0-100: (promedio − 1) / 4 × 100."""
    valores = [respuestas[i["clave"]] for i in criterio["items"]]
    return round((sum(valores) / len(valores) - 1) / 4 * 100, 1)


def puntaje_sus(respuestas: Dict[str, int]) -> float:
    """Puntaje SUS estándar (0-100): impares aportan (x − 1), pares (5 − x); la suma × 2,5."""
    suma = 0
    for n, clave in enumerate(CLAVES_SUS, start=1):
        x = respuestas[clave]
        suma += (x - 1) if n % 2 else (5 - x)
    return suma * 2.5


def lectura_sus(puntaje: float) -> str:
    """Interpretación habitual (Bangor, Kortum y Miller, 2009): 68 es el promedio de referencia."""
    if puntaje >= 85:
        return "Excelente"
    if puntaje >= 72:
        return "Buena"
    if puntaje >= 68:
        return "Aceptable (sobre el promedio)"
    if puntaje >= 51:
        return "Por debajo del promedio"
    return "Deficiente"


def instrumento() -> Dict:
    return {"escala": ESCALA, "criterios": CRITERIOS, "sus": SUS, "perfiles": PERFILES}
