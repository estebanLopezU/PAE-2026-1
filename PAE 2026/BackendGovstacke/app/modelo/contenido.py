"""Contenido teorico que explica GOVStake 360 dentro de la aplicacion.

Esta es la fuente unica de la parte teorica. La API la expone, la interfaz la
muestra y el agente conversacional la cita. La regla de arquitectura es que la
teoria no se escribe en el frontend: si cambia una definicion, cambia aqui y
cambia en todos los canales a la vez.

El contenido responde a tres preguntas:

* Que es GOVStake 360 y para que sirve.
* De donde viene el modelo que aplica.
* Cuales son sus limites y compromisos eticos.
"""

from typing import Dict, List

from .datos_tesis import PESOS_TESIS, PESOS_TESIS_NUMERADOR, RANGOS
from .escala import descripcion_escala
from .expresiones import CORRELACIONES_HIPOTESIS_F, EXPRESIONES, ORDEN_EXPRESIONES
from .plu import ESCALA_NIVELES, RANGOS_RELEVANCIA, TABLA_CASOS
from .ponderacion import TOTAL_PUNTOS
from .procedimiento import resumen_procedimiento
from .slx import resumen_slx

__all__ = ["QUE_ES", "PROPOSITO", "ETICA", "FUENTES", "resumen_teoria", "ficha_plu"]

QUE_ES = {
    "titulo": "Que es GOVStake 360",
    "frase": (
        "GOVStake 360 convierte la percepción del líder sobre sus grupos de "
        "interés en una jerarquía de atención, una recomendación de estilo de "
        "relacionamiento y un registro auditable de compromisos."
    ),
    "parrafos": [
        (
            "Una entidad pública no se relaciona con un público indiferenciado: "
            "se relaciona con grupos de interés que tienen poder, legitimidad y "
            "urgencia distintos. Tratarlos a todos igual desgasta recursos "
            "escasos y deja sin atención a quien realmente puede afectar o ser "
            "afectado por la decisión pública."
        ),
        (
            "GOVStake 360 ordena ese relacionamiento. Registra a los actores, "
            "recoge la valoración del líder sobre sus atributos, calcula la "
            "relevancia con su modelo de referencia, clasifica a cada actor y "
            "sugiere una expresión de liderazgo participativo. Todo queda con "
            "trazabilidad: quién valoró, cuándo y con qué ponderación."
        ),
        (
            "La aplicación no reemplaza el juicio del líder. Lo hace explícito, "
            "comparable y auditable. El líder decide; el sistema documenta por "
            "qué esa decisión es defendible."
        ),
    ],
    "pilares": [
        {
            "titulo": "Caracterizar",
            "descripcion": "Registrar actores con sus atributos y su contexto territorial.",
        },
        {
            "titulo": "Priorizar",
            "descripcion": "Calcular la relevancia y clasificar a cada actor con el modelo de relevancia.",
        },
        {
            "titulo": "Relacionar",
            "descripcion": "Sugerir la expresión de liderazgo y el protocolo de participación.",
        },
        {
            "titulo": "Auditar",
            "descripcion": "Registrar valoraciones, compromisos, alertas y decisiones de forma trazable.",
        },
    ],
}

PROPOSITO = {
    "titulo": "Para qué sirve en la gestión pública",
    "usos": [
        "Decidir a quien atender primero cuando los recursos y el tiempo son limitados.",
        "Justificar ante control interno y ciudadanía por qué un actor recibió atención preferente.",
        "Detectar actores con alta relevancia y baja frecuencia de contacto: relevancia no capturada.",
        "Detectar presión recurrente sobre actores poco formalizados: riesgo de conflicto.",
        "Cerrar el ciclo con compromisos, seguimiento y rendición de cuentas.",
    ],
}

ETICA = {
    "titulo": "Límites y compromisos éticos del modelo",
    "principios": [
        {
            "clave": "percepcion",
            "titulo": "El modelo mide percepción, no verdad objetiva",
            "detalle": (
                "Poder, legitimidad y urgencia se registran como los percibe el "
                "líder. Por eso cada valoración guarda quién la hizo y cuándo. "
                "Un actor sin valoración del líder se muestra como tal y no se "
                "auto-valora: inventar esa percepción falsearía el resultado."
            ),
        },
        {
            "clave": "finalidad",
            "titulo": "Finalidad legítima y minimización",
            "detalle": (
                "Los datos se usan para gestionar el relacionamiento con fines "
                "de interés público. Solo se registran los datos necesarios para "
                "esa finalidad; no se recogen categorías sensibles."
            ),
        },
        {
            "clave": "transparencia",
            "titulo": "Transparencia del cálculo",
            "detalle": (
                "La fórmula, los pesos, la escala y los rangos son públicos y "
                "están en la aplicación. Cualquier persona puede reproducir el "
                "resultado de un actor con los mismos datos."
            ),
        },
        {
            "clave": "supervision",
            "titulo": "Supervisión humana",
            "detalle": (
                "La expresión de liderazgo es una recomendación fundamentada, no "
                "una orden. El líder puede sobrescribirla y la valoración queda "
                "registrada con el origen del cambio."
            ),
        },
        {
            "clave": "anonimizacion",
            "titulo": "Anonimización en reportes",
            "detalle": (
                "Los reportes agregados no identifican personas naturales. Los "
                "datos de contacto solo se muestran a quien tiene rol de gestión "
                "sobre el actor."
            ),
        },
    ],
    "advertencia": (
        "El modelo de referencia fue construido y validado en un contexto "
        "organizacional específico. Aplicarlo a otra entidad exige revalorar los "
        "actores con la percepción de sus propios líderes; no se trasladan "
        "valoraciones de una entidad a otra."
    ),
}

FUENTES = {
    "principal": (
        "Mitchell, R. K., Agle, B. R. y Wood, D. J. (1997). Toward a theory of "
        "stakeholder identification and salience."
    ),
    "complementarias": [
        "Katz, D. y Kahn, R. L. (1978). The Social Psychology of Organizations.",
        "Grech, P. (2001). Metodología para la identificación y jerarquización de stakeholders.",
        "Yukl, G. (2010). Leadership in Organizations.",
    ],
    "nota_pesos": (
        "Los pesos usados por GOVStake son 13/30 poder, 10/30 legitimidad y "
        "7/30 urgencia, que son los únicos que reproducen los 64 valores de las "
        "tablas de casos del modelo de referencia."
    ),
}


def resumen_teoria() -> Dict[str, object]:
    """Todo el contenido teorico en un solo objeto para la interfaz."""
    return {
        "que_es": QUE_ES,
        "proposito": PROPOSITO,
        "etica": ETICA,
        "fuentes": FUENTES,
        "slx": resumen_slx(),
        "procedimiento": resumen_procedimiento(),
        "escala": descripcion_escala(),
        "niveles": ESCALA_NIVELES,
        "rangos": RANGOS_RELEVANCIA,
        "rangos_detalle": RANGOS,
        "pesos": dict(PESOS_TESIS),
        "pesos_numerador": dict(PESOS_TESIS_NUMERADOR),
        "puntos_ponderacion": TOTAL_PUNTOS,
        "expresiones": [dict(EXPRESIONES[clave]) for clave in ORDEN_EXPRESIONES],
        "correlaciones": [dict(c) for c in CORRELACIONES_HIPOTESIS_F],
        "total_casos": len(TABLA_CASOS),
    }


def ficha_plu(caso: Dict[str, object]) -> Dict[str, object]:
    """Ficha de un caso PLU con la aritmetica paso a paso para la interfaz."""
    pasos: List[Dict[str, object]] = []
    total = 0.0
    for atributo in ("poder", "legitimidad", "urgencia"):
        nivel = int(caso[atributo])
        peso = float(PESOS_TESIS[atributo])
        aporte = round(nivel * peso, 4)
        total += aporte
        pasos.append(
            {
                "atributo": atributo,
                "nivel": nivel,
                "peso": round(peso, 6),
                "peso_porcentaje": round(peso * 100, 2),
                "aporte": round(aporte, 4),
            }
        )
    return {
        **caso,
        "pasos": pasos,
        "suma": round(total, 4),
    }
