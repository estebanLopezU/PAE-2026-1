"""Instrumento de evaluación de stakeholders del doctorado (Liderazgo y Grupos de Interés).

Es la versión digital del cuestionario en papel de la Universidad Nacional de
Colombia, adaptado para que lo responda cualquier persona (no solo directivos
universitarios) y para que evalúe a cualquier actor de GOVStake 360:

1. Perfil de quien responde: persona natural o jurídica, estudios, edad, cargos,
   tiempo de servicio y distancia jerárquica.
2. Perfil del cargo (opcional): responsabilidades, autonomía y relaciones.
3. Preferencias en la conducción de grupos (opcional): las doce situaciones del
   instrumento de liderazgo situacional de Hersey y Blanchard (versión Self).
4. Relevancia de los stakeholders: poder, legitimidad, urgencia y frecuencia de
   los intentos de influencia de cada rama del actor evaluado (Mitchell et al.,
   1997; taxonomía de Vieira, 2012).

Todas las escalas de calificación son ordinales de cuatro niveles:
3 = alta, 2 = media, 1 = baja, 0 = nula.
"""

from typing import Dict, List

ESCALA = [
    {"valor": 3, "etiqueta": "Alta"},
    {"valor": 2, "etiqueta": "Media"},
    {"valor": 1, "etiqueta": "Baja"},
    {"valor": 0, "etiqueta": "Nula"},
]

TIPOS_PERSONA = [
    {"clave": "natural", "etiqueta": "Persona natural"},
    {"clave": "juridica", "etiqueta": "Persona jurídica"},
]

SEXOS = [
    {"clave": "hombre", "etiqueta": "Hombre"},
    {"clave": "mujer", "etiqueta": "Mujer"},
    {"clave": "otro", "etiqueta": "Otro"},
    {"clave": "no_responde", "etiqueta": "Prefiero no decirlo"},
]

# Reemplaza la "vinculación docente/administrativo" del formulario universitario.
SITUACIONES_LABORALES = [
    {"clave": "directivo", "etiqueta": "Directivo o jefe"},
    {"clave": "profesional", "etiqueta": "Profesional"},
    {"clave": "tecnico", "etiqueta": "Técnico o tecnólogo"},
    {"clave": "asistencial", "etiqueta": "Asistencial u operativo"},
    {"clave": "docente", "etiqueta": "Docente o investigador"},
    {"clave": "contratista", "etiqueta": "Contratista o independiente"},
    {"clave": "empresario", "etiqueta": "Empresario o representante legal"},
    {"clave": "estudiante", "etiqueta": "Estudiante"},
    {"clave": "no_trabaja", "etiqueta": "No trabaja actualmente"},
    {"clave": "pensionado", "etiqueta": "Pensionado"},
    {"clave": "otro", "etiqueta": "Otro"},
]

NIVELES_ESTUDIO = [
    {"clave": "bachiller", "etiqueta": "Bachillerato"},
    {"clave": "tecnico", "etiqueta": "Técnico"},
    {"clave": "tecnologo", "etiqueta": "Tecnólogo"},
    {"clave": "pregrado", "etiqueta": "Pregrado (profesional)"},
    {"clave": "especializacion", "etiqueta": "Especialización"},
    {"clave": "maestria", "etiqueta": "Maestría"},
    {"clave": "doctorado", "etiqueta": "Doctorado (Ph. D.)"},
    {"clave": "posdoctorado", "etiqueta": "Posdoctorado"},
]

RANGOS_EDAD = [
    {"clave": "menos_20", "etiqueta": "Menos de 20"},
    {"clave": "20_25", "etiqueta": "20-25"},
    {"clave": "26_30", "etiqueta": "26-30"},
    {"clave": "31_35", "etiqueta": "31-35"},
    {"clave": "36_40", "etiqueta": "36-40"},
    {"clave": "41_45", "etiqueta": "41-45"},
    {"clave": "46_50", "etiqueta": "46-50"},
    {"clave": "mas_50", "etiqueta": "Más de 50"},
]

# Niveles entre el cargo de quien responde y el máximo directivo de su organización.
DISTANCIA_JERARQUICA = [
    {"valor": 0, "etiqueta": "0", "ejemplos": "Es el máximo directivo: presidente, alcalde, gobernador, rector, gerente general o representante legal."},
    {"valor": 1, "etiqueta": "1", "ejemplos": "Reporta directamente al máximo directivo: ministro, secretario de despacho, vicerrector, vicepresidente."},
    {"valor": 2, "etiqueta": "2", "ejemplos": "Director, jefe de oficina, decano o subdirector."},
    {"valor": 3, "etiqueta": "3", "ejemplos": "Coordinador, jefe de grupo o de área."},
    {"valor": 4, "etiqueta": "4", "ejemplos": "Profesional, asesor o docente sin cargo directivo."},
    {"valor": 5, "etiqueta": "5 o más", "ejemplos": "Técnico, asistencial, operativo, contratista o practicante."},
]

# Preguntas 5 a 8 del formulario: perfil del cargo actual.
VARIABLES_CARGO = [
    {
        "clave": "responsabilidades",
        "nombre": "Responsabilidades",
        "pregunta": "Indique el grado de responsabilidad que posee en su cargo respecto de cada una de las categorías.",
        "categorias": [
            {"clave": "dinero", "nombre": "Dinero"},
            {"clave": "personas", "nombre": "Personas"},
            {"clave": "infraestructura", "nombre": "Infraestructura y equipos"},
            {"clave": "informacion", "nombre": "Información"},
            {"clave": "decisiones", "nombre": "Decisiones"},
        ],
    },
    {
        "clave": "autonomia",
        "nombre": "Autonomía",
        "pregunta": "Indique el grado de autonomía que ejerce en su cargo respecto de cada una de las categorías.",
        "categorias": [
            {"clave": "dinero", "nombre": "Dinero"},
            {"clave": "personas", "nombre": "Personas"},
            {"clave": "infraestructura", "nombre": "Infraestructura y equipos"},
            {"clave": "informacion", "nombre": "Información"},
            {"clave": "decisiones", "nombre": "Decisiones"},
        ],
    },
    {
        "clave": "relaciones_internas",
        "nombre": "Relaciones internas",
        "pregunta": (
            "En su cargo se relaciona con superiores (ascendentes), con subalternos "
            "(descendentes) y con colegas de nivel similar (laterales)."
        ),
        "categorias": [
            {"clave": "ascendentes", "nombre": "Ascendentes"},
            {"clave": "descendentes", "nombre": "Descendentes"},
            {"clave": "laterales", "nombre": "Laterales"},
        ],
    },
    {
        "clave": "relaciones_externas",
        "nombre": "Relaciones externas",
        "pregunta": (
            "Se relaciona con personas o grupos externos a su organización: usted inicia "
            "el contacto (salientes) o ellos lo buscan a usted (entrantes)."
        ),
        "categorias": [
            {"clave": "salientes", "nombre": "Salientes"},
            {"clave": "entrantes", "nombre": "Entrantes"},
        ],
    },
]

# Estilos del liderazgo situacional (Hersey y Blanchard).
ESTILOS_LIDERAZGO = {
    "E1": {"nombre": "Dirigir", "descripcion": "Mucha atención a la tarea y poca a la relación: el líder define qué, cómo y cuándo, y supervisa de cerca."},
    "E2": {"nombre": "Persuadir", "descripcion": "Mucha atención a la tarea y a la relación: el líder decide, pero explica y dialoga."},
    "E3": {"nombre": "Participar", "descripcion": "Mucha atención a la relación y poca a la tarea: el líder comparte la decisión y apoya."},
    "E4": {"nombre": "Delegar", "descripcion": "Poca atención a la tarea y a la relación: el grupo decide y ejecuta por su cuenta."},
}

# Doce situaciones del instrumento "Preferencias en la conducción de grupos".
# "estilos" asigna cada alternativa a un estilo. La clave se derivó del texto de
# cada alternativa (tarea alta/baja y relación alta/baja); conviene validarla con
# la clave de calificación de la tesis antes de usarla para conclusiones.
SITUACIONES_LIDERAZGO: List[Dict[str, object]] = [
    {"numero": 1, "situacion": "Sus subordinados no han estado correspondiendo a su diálogo amistoso y su evidente interés por el bienestar de ellos: el rendimiento es cada vez peor.",
     "alternativas": {"A": "Insiste en el empleo de procedimientos uniformes y en la necesidad de cumplir las tareas.", "B": "Permite que dialoguen con usted y no los presiona.", "C": "Habla con los subordinados y luego determina los objetivos.", "D": "Permite que ellos definan sus tareas y plazos."},
     "estilos": {"A": "E1", "B": "E3", "C": "E2", "D": "E4"}},
    {"numero": 2, "situacion": "El desempeño de su grupo está mejorando notablemente. Usted percibe que todos los integrantes de su grupo son conscientes de sus funciones y compromisos.",
     "alternativas": {"A": "Inicia una interacción amistosa, pero permanece seguro(a) de que todos los integrantes deben ser conscientes de sus funciones y compromisos.", "B": "No toma ninguna medida determinante.", "C": "Hace lo posible para que el grupo se sienta importante y comprometido.", "D": "Enfatiza en la importancia de las tareas y plazos."},
     "estilos": {"A": "E2", "B": "E4", "C": "E3", "D": "E1"}},
    {"numero": 3, "situacion": "Los integrantes de su grupo no han sido capaces de resolver un problema específico. Normalmente los ha dejado solos. El desempeño del grupo y las relaciones interpersonales han sido buenas.",
     "alternativas": {"A": "Hace participar al grupo para tratar de resolver el problema conjuntamente con usted.", "B": "Deja la solución en manos del grupo.", "C": "Actúa con rapidez y firmeza para corregir y volver a dirigir.", "D": "Estimula al grupo a trabajar sobre el problema y los anima para que ellos mismos lo resuelvan."},
     "estilos": {"A": "E2", "B": "E4", "C": "E1", "D": "E3"}},
    {"numero": 4, "situacion": "Está considerando un cambio importante. Sus subordinados tienen buenos antecedentes de ejecución. Respetan la necesidad de cambios.",
     "alternativas": {"A": "Permite la participación del grupo para elaborar el cambio y los anima a implementarlos.", "B": "Anuncia los cambios y luego los implanta supervisando de cerca.", "C": "Permite al grupo elegir su rumbo.", "D": "Incorpora las recomendaciones del grupo pero usted dirige el cambio."},
     "estilos": {"A": "E3", "B": "E1", "C": "E4", "D": "E2"}},
    {"numero": 5, "situacion": "El desempeño de su grupo ha empeorado durante los últimos meses. Los integrantes no se han preocupado por alcanzar los objetivos. Fue necesario que se les recordara continuamente el cumplimiento de sus tareas. Usted percibe que los integrantes no tienen muy claras sus funciones.",
     "alternativas": {"A": "Permite al grupo elegir el rumbo.", "B": "Incorpora las sugerencias del grupo, pero controla que los objetivos sean cumplidos.", "C": "Redefine las metas y supervisa cuidadosamente.", "D": "Permite la participación del grupo en la determinación de metas y los anima a alcanzarlas."},
     "estilos": {"A": "E4", "B": "E2", "C": "E1", "D": "E3"}},
    {"numero": 6, "situacion": "Usted se encontró con una situación bien manejada. El directivo que ocupaba el cargo antes que usted era enérgico con el grupo. Usted quiere que se mantenga una situación productiva, pero le gustaría empezar a humanizar el ambiente.",
     "alternativas": {"A": "Hace lo posible para que el grupo se sienta importante y comprometido.", "B": "Recalca la importancia que tienen las tareas y los plazos.", "C": "Es cauto(a) y no interviene.", "D": "Hace participar al grupo en la toma de decisiones, pero controla que se cumplan los objetivos."},
     "estilos": {"A": "E3", "B": "E1", "C": "E4", "D": "E2"}},
    {"numero": 7, "situacion": "Usted está considerando cambios importantes en su estructura organizacional. Los integrantes del grupo han estado sugiriendo la necesidad de estos cambios. El grupo ha demostrado efectividad en sus operaciones cotidianas.",
     "alternativas": {"A": "Define el cambio y supervisa cuidadosamente.", "B": "Obtiene la aprobación del cambio por parte del grupo y permite que sus integrantes organicen la implementación.", "C": "Está dispuesto(a) a hacer los cambios sugeridos, pero mantiene el control de la implementación.", "D": "Permite que ellos realicen los cambios sin meterse."},
     "estilos": {"A": "E1", "B": "E3", "C": "E2", "D": "E4"}},
    {"numero": 8, "situacion": "El desempeño del grupo y las relaciones interpersonales son buenas. Usted se siente un poco inseguro por su falta de dirección grupal.",
     "alternativas": {"A": "No se mete con el grupo.", "B": "Discute la situación con el grupo y luego inicia los cambios necesarios.", "C": "Encamina sus subordinados a trabajar de una manera bien definida.", "D": "Evita ser duro(a) con el grupo para no perjudicar las relaciones jefe - subordinado."},
     "estilos": {"A": "E4", "B": "E2", "C": "E1", "D": "E3"}},
    {"numero": 9, "situacion": "Su superior lo(a) ha dejado asignado(a) para dirigir un equipo de trabajo que está muy retrasado en la preparación de las sugerencias de cambio que se le solicitaron. El grupo no tiene claros sus objetivos. La asistencia a las reuniones ha sido deficiente. Las reuniones se han convertido en reuniones sociales. Potencialmente el grupo tiene el talento necesario para colaborar.",
     "alternativas": {"A": "Deja que el grupo lo resuelva.", "B": "Incorpora las recomendaciones del grupo, pero controla que se cumplan los objetivos.", "C": "Redefine las metas y supervisa cuidadosamente.", "D": "Motiva al grupo para la preparación de las sugerencias de cambio y no los presiona."},
     "estilos": {"A": "E4", "B": "E2", "C": "E1", "D": "E3"}},
    {"numero": 10, "situacion": "Sus subordinados que en general están capacitados para asumir responsabilidades, no están correspondiendo a su reciente definición de funciones.",
     "alternativas": {"A": "Permite la participación grupal en la redefinición de funciones, pero no los presiona.", "B": "Redefine las funciones y supervisa cuidadosamente.", "C": "Evita la confrontación sin ejercer presión.", "D": "Incorpora las sugerencias del grupo, pero controla que se cumplan las nuevas funciones."},
     "estilos": {"A": "E3", "B": "E1", "C": "E4", "D": "E2"}},
    {"numero": 11, "situacion": "Ha sido promovido(a) a un cargo nuevo. El jefe anterior no se metía en los asuntos grupales. El grupo ha manejado correctamente sus tareas. Las interrelaciones grupales son buenas.",
     "alternativas": {"A": "Encamina a los subordinados para que trabajen de una manera bien definida.", "B": "Permite la participación de los subordinados en la toma de decisiones y apoya los aportes valiosos.", "C": "Discute el desempeño anterior con el grupo, luego analiza la necesidad de prácticas nuevas.", "D": "Deja que el grupo siga solo."},
     "estilos": {"A": "E1", "B": "E3", "C": "E2", "D": "E4"}},
    {"numero": 12, "situacion": "Recientes informes señalan ciertas dificultades internas entre los subordinados. El grupo tiene una excelente historia de desempeño. Los integrantes han mantenido eficazmente las metas a largo plazo y han trabajado armónicamente durante el último año. Todos están bien capacitados para la tarea.",
     "alternativas": {"A": "Ensaya su solución con los subordinados y analiza la necesidad de prácticas nuevas.", "B": "Permite a los integrantes del grupo buscar la solución por sí mismos.", "C": "Actúa con rapidez y firmeza para corregir y volver a dirigir.", "D": "Permite la discusión con el grupo pero trata de no perjudicar las relaciones jefe - subordinado."},
     "estilos": {"A": "E2", "B": "E4", "C": "E1", "D": "E3"}},
]

ATRIBUTOS = [
    {"clave": "poder", "nombre": "Poder", "definicion": (
        "Capacidad de un stakeholder para hacer que alguien (un directivo) haga algo que de otra forma no "
        "estaría dispuesto a hacer. Sus fuentes pueden ser coercitivas, utilitarias o normativas.")},
    {"clave": "legitimidad", "nombre": "Legitimidad", "definicion": (
        "Percepción generalizada de que las acciones del stakeholder son deseables, correctas o apropiadas, "
        "según las normas, valores y creencias de la organización.")},
    {"clave": "urgencia", "nombre": "Urgencia", "definicion": (
        "Grado en el que el stakeholder reclama ser atendido de forma inmediata, por la sensibilidad al "
        "tiempo y la criticidad de su exigencia.")},
    {"clave": "frecuencia", "nombre": "Frecuencia de los intentos de influencia", "definicion": (
        "Con qué frecuencia, en el último semestre, ese grupo intentó influir en usted: visitas, llamadas, "
        "cartas, correos o mensajes por medio de otras personas o grupos.")},
]

INSTRUCCIONES_RELEVANCIA = (
    "Un stakeholder (o grupo de interés) es cualquier grupo o individuo que puede afectar o es afectado por "
    "la organización. Para cada rama del actor que elija, señale en la escala la influencia que el poder, la "
    "legitimidad y la urgencia de esa rama pueden tener sobre su comportamiento en su papel actual. Luego "
    "valore la frecuencia de sus intentos de influencia durante el último semestre."
)

# Ramas (grupos de interés) que se evalúan de cada tipo de actor. Para las
# universidades se usan las once de la taxonomía de Vieira (2012) del
# formulario original; para los demás tipos, sus grupos de interés principales.
_RAMAS_ENTIDAD_PUBLICA = [
    ("alta_direccion", "Alta dirección y directivos de la entidad"),
    ("gobierno_nacional", "Gobierno nacional (ministerios y sector administrativo)"),
    ("congreso", "Congreso de la República"),
    ("entes_control", "Entes de control (Procuraduría, Contraloría, Defensoría)"),
    ("servidores", "Servidores públicos y contratistas"),
    ("ciudadania", "Ciudadanía usuaria de sus servicios"),
    ("territorios", "Gobiernos territoriales (gobernaciones y alcaldías)"),
    ("empresas", "Empresas y gremios"),
    ("medios", "Medios de comunicación"),
    ("organizaciones", "Organizaciones sociales y veedurías"),
    ("cooperacion", "Cooperación internacional"),
]

RAMAS_POR_TIPO: Dict[str, List[tuple]] = {
    "universidad": [
        ("directivas", "Directivas de la universidad"),
        ("gobierno", "Gobierno"),
        ("profesores", "Profesores"),
        ("estudiantes", "Estudiantes"),
        ("grupos_investigacion", "Grupos de investigación"),
        ("financiadores", "Financiadores (diferentes al Gobierno)"),
        ("graduados", "Graduados"),
        ("administrativos", "Administrativos de la universidad (diferentes a las directivas)"),
        ("empresas", "Empresas"),
        ("sociedad", "Sociedad en general"),
        ("medio_ambiente", "Medio ambiente"),
    ],
    "entidad_publica": _RAMAS_ENTIDAD_PUBLICA,
    "gobierno_local": [
        ("alcalde", "Alcalde y gabinete"),
        ("concejo", "Concejo municipal"),
        ("ciudadania", "Ciudadanía y juntas de acción comunal"),
        ("servidores", "Servidores públicos de la alcaldía"),
        ("entes_control", "Personería y entes de control"),
        ("gobernacion", "Gobernación y Gobierno nacional"),
        ("empresas", "Empresas y comercio local"),
        ("medios", "Medios locales"),
        ("organizaciones", "Organizaciones sociales y veedurías"),
    ],
    "gobierno_departamental": [
        ("gobernador", "Gobernador y gabinete"),
        ("asamblea", "Asamblea departamental"),
        ("alcaldias", "Alcaldías del departamento"),
        ("gobierno_nacional", "Gobierno nacional"),
        ("entes_control", "Entes de control"),
        ("ciudadania", "Ciudadanía"),
        ("empresas", "Empresas y gremios"),
        ("medios", "Medios de comunicación"),
        ("organizaciones", "Organizaciones sociales"),
    ],
    "concejo_municipal": [
        ("bancadas", "Bancadas y partidos políticos"),
        ("alcaldia", "Alcaldía"),
        ("ciudadania", "Ciudadanía y electores"),
        ("organizaciones", "Organizaciones sociales y JAC"),
        ("entes_control", "Personería y entes de control"),
        ("medios", "Medios de comunicación"),
        ("empresas", "Empresas y gremios locales"),
    ],
    "entidad_control": [
        ("direccion", "Dirección de la entidad de control"),
        ("entidades_vigiladas", "Entidades vigiladas"),
        ("congreso", "Congreso y corporaciones públicas"),
        ("ciudadania", "Ciudadanía y denunciantes"),
        ("veedurias", "Veedurías ciudadanas"),
        ("medios", "Medios de comunicación"),
        ("rama_judicial", "Rama judicial y Fiscalía"),
    ],
    "veeduria": [
        ("integrantes", "Integrantes de la veeduría"),
        ("ciudadania", "Comunidad que representa"),
        ("entidades_vigiladas", "Entidades vigiladas"),
        ("entes_control", "Entes de control"),
        ("medios", "Medios de comunicación"),
        ("redes", "Redes de veedurías y organizaciones aliadas"),
    ],
    "organizaciones": [
        ("lideres", "Líderes y junta directiva"),
        ("base_social", "Base social y afiliados"),
        ("financiadores", "Financiadores y cooperantes"),
        ("entidades_publicas", "Entidades públicas"),
        ("aliados", "Organizaciones aliadas"),
        ("medios", "Medios de comunicación"),
    ],
    "ciudadania": [
        ("lideres", "Líderes comunitarios"),
        ("jac", "Juntas de acción comunal"),
        ("jovenes", "Jóvenes"),
        ("mujeres", "Organizaciones de mujeres"),
        ("grupos_etnicos", "Grupos étnicos"),
        ("adultos_mayores", "Adultos mayores y población vulnerable"),
    ],
    "servidor_publico": [
        ("directivos", "Directivos"),
        ("sindicatos", "Sindicatos"),
        ("planta", "Servidores de planta"),
        ("contratistas", "Contratistas"),
        ("talento_humano", "Talento humano"),
        ("entes_control", "Entes de control disciplinario"),
    ],
    "empresa": [
        ("directivos", "Directivos y accionistas"),
        ("trabajadores", "Trabajadores"),
        ("clientes", "Clientes"),
        ("proveedores", "Proveedores"),
        ("gremios", "Gremios"),
        ("reguladores", "Reguladores y Gobierno"),
        ("comunidad", "Comunidad del entorno"),
    ],
    "medios": [
        ("direccion", "Dirección editorial"),
        ("periodistas", "Periodistas"),
        ("audiencias", "Audiencias"),
        ("anunciantes", "Anunciantes"),
        ("fuentes", "Fuentes oficiales"),
        ("redes", "Redes sociales y creadores de contenido"),
    ],
    "cooperacion": [
        ("agencias", "Agencias de cooperación"),
        ("gobierno_nacional", "Gobierno nacional"),
        ("ejecutores", "Organizaciones ejecutoras"),
        ("beneficiarios", "Comunidades beneficiarias"),
        ("entes_control", "Entes de control y auditores"),
    ],
}

# Si un tipo no tiene ramas propias se usan las de entidad pública.
RAMAS_POR_DEFECTO = _RAMAS_ENTIDAD_PUBLICA


def ramas_de_tipo(tipo: str) -> List[Dict[str, str]]:
    """Ramas que se evalúan para un tipo de actor."""
    ramas = RAMAS_POR_TIPO.get(tipo or "", RAMAS_POR_DEFECTO)
    return [{"clave": clave, "nombre": nombre} for clave, nombre in ramas]


def claves_validas(lista: List[Dict[str, object]], campo: str = "clave") -> set:
    return {item[campo] for item in lista}


def perfil_liderazgo(respuestas: Dict[str, str]) -> Dict[str, object]:
    """Cuenta cuántas veces se eligió cada estilo y devuelve el estilo principal.

    ``respuestas`` va del número de situación (como texto) a la letra elegida.
    """
    conteo = {estilo: 0 for estilo in ESTILOS_LIDERAZGO}
    por_numero = {str(s["numero"]): s for s in SITUACIONES_LIDERAZGO}
    contestadas = 0
    for numero, letra in (respuestas or {}).items():
        situacion = por_numero.get(str(numero))
        if not situacion or letra not in situacion["estilos"]:
            continue
        conteo[situacion["estilos"][letra]] += 1
        contestadas += 1
    if not contestadas:
        return {"contestadas": 0, "conteo": conteo, "principal": None, "secundario": None}
    orden = sorted(conteo.items(), key=lambda par: (-par[1], par[0]))
    principal = orden[0][0]
    secundario = orden[1][0] if orden[1][1] > 0 else None
    return {
        "contestadas": contestadas,
        "conteo": conteo,
        "principal": principal,
        "principal_nombre": ESTILOS_LIDERAZGO[principal]["nombre"],
        "secundario": secundario,
        "secundario_nombre": ESTILOS_LIDERAZGO[secundario]["nombre"] if secundario else None,
    }


def instrumento_publico() -> Dict[str, object]:
    """Catálogo completo para construir el formulario en la interfaz."""
    return {
        "escala": ESCALA,
        "tipos_persona": TIPOS_PERSONA,
        "sexos": SEXOS,
        "situaciones_laborales": SITUACIONES_LABORALES,
        "niveles_estudio": NIVELES_ESTUDIO,
        "rangos_edad": RANGOS_EDAD,
        "distancia_jerarquica": DISTANCIA_JERARQUICA,
        "variables_cargo": VARIABLES_CARGO,
        "estilos_liderazgo": ESTILOS_LIDERAZGO,
        "situaciones_liderazgo": [
            {"numero": s["numero"], "situacion": s["situacion"], "alternativas": s["alternativas"]}
            for s in SITUACIONES_LIDERAZGO
        ],
        "atributos": ATRIBUTOS,
        "instrucciones_relevancia": INSTRUCCIONES_RELEVANCIA,
    }
