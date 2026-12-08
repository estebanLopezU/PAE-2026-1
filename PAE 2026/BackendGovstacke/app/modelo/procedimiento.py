"""Las cinco etapas de la metodologia procesal del doctorado (capitulo 4).

El doctorado propone un procedimiento replicable para clasificar a los grupos
de interes. GOVStake 360 lo implementa de punta a punta y registra en que
etapa esta cada entidad, de modo que el resultado no sea una caja negra.

1. Ponderar los atributos (apareamiento de tres parejas, diez puntos cada una).
2. Identificar las combinaciones posibles (64 casos PLU).
3. Identificar los actores y clasificar su estado (nulo, latente, expectante,
   definitivo) segun cuantos atributos posean.
4. Ordenar ascendentemente por la relevancia calculada.
5. Clasificar la relevancia en los rangos definidos.
"""

from typing import Dict, List

__all__ = ["ETAPAS", "resumen_procedimiento"]

ETAPAS = [
    {
        "numero": 1,
        "clave": "ponderacion",
        "nombre": "Ponderar los atributos",
        "descripcion": (
            "Se comparan los tres atributos por parejas y se reparten diez "
            "puntos en cada pareja: poder-legitimidad, poder-urgencia y "
            "legitimidad-urgencia. El total es de treinta puntos."
        ),
        "entrada": "Juicio del entrevistado o del líder.",
        "salida": "Factores de ponderación que suman 1.",
        "evidencia_en_govstake": "Ponderación por parejas al valorar un actor.",
        "cita": "Adaptado de Grech (2001).",
    },
    {
        "numero": 2,
        "clave": "combinaciones",
        "nombre": "Identificar las combinaciones posibles",
        "descripcion": (
            "Con una escala de cuatro niveles por atributo existen 4 x 4 x 4 "
            "= 64 combinaciones posibles. Cada combinación se identifica con "
            "un código PLU de tres dígitos."
        ),
        "entrada": "Escala verbal cerrada de cuatro niveles.",
        "salida": "Tabla de 64 casos con su identificación de Mitchell.",
        "evidencia_en_govstake": "Tabla de los 64 casos en Fundamentos.",
        "cita": "Modelo PLU: tabla de los 64 casos.",
    },
    {
        "numero": 3,
        "clave": "actores_estado",
        "nombre": "Identificar los actores y clasificar su estado",
        "descripcion": (
            "Cada actor recibe un nivel en poder, legitimidad y urgencia. "
            "Según cuántos atributos tenga presentes se clasifica como nulo, "
            "latente, expectante o definitivo."
        ),
        "entrada": "Percepción del líder sobre cada actor.",
        "salida": "Código PLU, identificación de Mitchell y estado.",
        "evidencia_en_govstake": "Columna Mitchell de Actores y página Clasificación Mitchell.",
        "cita": "Modelo PLU: identificación y estado de cada actor.",
    },
    {
        "numero": 4,
        "clave": "orden",
        "nombre": "Ordenar por relevancia calculada",
        "descripcion": (
            "La relevancia es la suma de los puntos de cada atributo "
            "multiplicados por su factor de ponderación. Los actores se "
            "ordenan de menor a mayor relevancia."
        ),
        "entrada": "Niveles de los atributos y pesos vigentes.",
        "salida": "Lista ordenada con la relevancia de cada actor (0 a 3).",
        "evidencia_en_govstake": "Columna Relevancia de la Clasificación Mitchell.",
        "cita": "Modelo PLU: relevancia ponderada.",
    },
    {
        "numero": 5,
        "clave": "rango",
        "nombre": "Clasificar la relevancia por rango",
        "descripcion": (
            "La relevancia calculada se clasifica en los rangos de la tabla: "
            "nula, baja, media-baja, media-alta y alta. El rango orienta la "
            "intensidad de la atención y la expresión de liderazgo sugerida."
        ),
        "entrada": "Relevancia calculada en el paso anterior.",
        "salida": "Rango de relevancia y jerarquía del actor.",
        "evidencia_en_govstake": "Rango mostrado junto a la relevancia de cada actor.",
        "cita": "Modelo PLU: rangos de relevancia.",
    },
]


def resumen_procedimiento() -> Dict[str, object]:
    """Procedimiento completo listo para la API y la interfaz."""
    return {
        "nombre": "Metodología procesal en cinco etapas",
        "descripcion": (
            "Procedimiento replicable para clasificar grupos de "
            "interés. Cada etapa queda registrada y es auditable en GOVStake."
        ),
        "etapas": [dict(etapa) for etapa in ETAPAS],
        "total": len(ETAPAS),
    }
