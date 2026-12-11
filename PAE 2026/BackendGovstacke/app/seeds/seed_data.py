"""Datos simulados de actores para el prototipo GOVStake 360.

Solo se cargan si la tabla de actores está vacía. Útil para validar el
modelo con un caso piloto sin depender de datos institucionales reales.
"""
from sqlalchemy.orm import Session

from ..models import Actor, ActorVariables


ACTORES_DE_EJEMPLO = [
    {
        "nombre": "Alcaldía de [Municipio]",
        "tipo": "gobierno_local",
        "descripcion": "Entidad territorial responsable de la administración municipal.",
        "institucion": "Alcaldía Municipal",
        "es_interno": True,
        "variables": {"poder": 85, "legitimidad": 75, "influencia": 80, "interes": 90,
                      "dependencia": 60, "capacidad_movilizacion": 70, "posicion": 85,
                      "historial_participacion": 80, "riesgo_conflicto": 20, "canales_relacionamiento": 85,
                      "urgencia": 70, "frecuencia_intentos": 40},
    },
    {
        "nombre": "Concejo Municipal",
        "tipo": "concejo_municipal",
        "descripcion": "Corporación de elección popular que ejerce control político.",
        "institucion": "Concejo Municipal",
        "es_interno": False,
        "variables": {"poder": 80, "legitimidad": 85, "influencia": 75, "interes": 80,
                      "dependencia": 40, "capacidad_movilizacion": 75, "posicion": 70,
                      "historial_participacion": 75, "riesgo_conflicto": 45, "canales_relacionamiento": 80,
                      "urgencia": 55, "frecuencia_intentos": 35},
    },
    {
        "nombre": "Veeduría Ciudadana",
        "tipo": "veeduria",
        "descripcion": "Organización de la sociedad civil que ejerce control social.",
        "institucion": "Organización social",
        "es_interno": False,
        "variables": {"poder": 55, "legitimidad": 70, "influencia": 60, "interes": 90,
                      "dependencia": 30, "capacidad_movilizacion": 80, "posicion": 40,
                      "historial_participacion": 85, "riesgo_conflicto": 75, "canales_relacionamiento": 65,
                      "urgencia": 65, "frecuencia_intentos": 70},
    },
    {
        "nombre": "Comunidad Local / Ciudadanía",
        "tipo": "ciudadania",
        "descripcion": "Población del territorio, principal beneficiaria de la gestión pública.",
        "institucion": None,
        "es_interno": False,
        "variables": {"poder": 45, "legitimidad": 80, "influencia": 50, "interes": 95,
                      "dependencia": 70, "capacidad_movilizacion": 75, "posicion": 60,
                      "historial_participacion": 50, "riesgo_conflicto": 60, "canales_relacionamiento": 55,
                      "urgencia": 85, "frecuencia_intentos": 75},
    },
    {
        "nombre": "Empresa de Servicios Públicos Regional",
        "tipo": "empresa",
        "descripcion": "Empresa prestadora de servicios públicos con incidencia territorial.",
        "institucion": "Empresa de Servicios Públicos",
        "es_interno": False,
        "variables": {"poder": 70, "legitimidad": 55, "influencia": 75, "interes": 65,
                      "dependencia": 50, "capacidad_movilizacion": 50, "posicion": 75,
                      "historial_participacion": 45, "riesgo_conflicto": 35, "canales_relacionamiento": 70,
                      "urgencia": 60, "frecuencia_intentos": 55},
    },
    {
        "nombre": "Universidad Pública Local",
        "tipo": "universidad",
        "descripcion": "Institución de educación superior con capacidad de investigación y análisis.",
        "institucion": "Universidad Pública",
        "es_interno": False,
        "variables": {"poder": 50, "legitimidad": 80, "influencia": 60, "interes": 75,
                      "dependencia": 35, "capacidad_movilizacion": 45, "posicion": 80,
                      "historial_participacion": 70, "riesgo_conflicto": 15, "canales_relacionamiento": 75,
                      "urgencia": 45, "frecuencia_intentos": 40},
    },
    {
        "nombre": "Medios de Comunicación Regionales",
        "tipo": "medios",
        "descripcion": "Prensa y medios con capacidad de difusión e influencia en la opinión.",
        "institucion": "Medios de Comunicación",
        "es_interno": False,
        "variables": {"poder": 60, "legitimidad": 45, "influencia": 85, "interes": 60,
                      "dependencia": 25, "capacidad_movilizacion": 60, "posicion": 55,
                      "historial_participacion": 40, "riesgo_conflicto": 50, "canales_relacionamiento": 50,
                      "urgencia": 50, "frecuencia_intentos": 65},
    },
    {
        "nombre": "Entidad de Control (Contraloría/Procuraduría)",
        "tipo": "entidad_control",
        "descripcion": "Órgano de control fiscal y disciplinario.",
        "institucion": "Entidad de Control",
        "es_interno": False,
        "variables": {"poder": 90, "legitimidad": 90, "influencia": 85, "interes": 80,
                      "dependencia": 20, "capacidad_movilizacion": 55, "posicion": 70,
                      "historial_participacion": 65, "riesgo_conflicto": 30, "canales_relacionamiento": 70,
                      "urgencia": 80, "frecuencia_intentos": 45},
    },
    {
        "nombre": "Asociación de Usuarios / JAC",
        "tipo": "organizaciones",
        "descripcion": "Organizaciones comunitarias de base territorial.",
        "institucion": "Organización comunitaria",
        "es_interno": False,
        "variables": {"poder": 40, "legitimidad": 65, "influencia": 50, "interes": 85,
                      "dependencia": 65, "capacidad_movilizacion": 70, "posicion": 60,
                      "historial_participacion": 75, "riesgo_conflicto": 55, "canales_relacionamiento": 50,
                      "urgencia": 70, "frecuencia_intentos": 60},
    },
    {
        "nombre": "Gobernación Departamental",
        "tipo": "gobierno_departamental",
        "descripcion": "Administración departamental con articulación territorial.",
        "institucion": "Gobernación",
        "es_interno": False,
        "variables": {"poder": 85, "legitimidad": 70, "influencia": 80, "interes": 70,
                      "dependencia": 40, "capacidad_movilizacion": 70, "posicion": 80,
                      "historial_participacion": 60, "riesgo_conflicto": 25, "canales_relacionamiento": 70,
                      "urgencia": 45, "frecuencia_intentos": 30},
    },
]

# Cuentas anteriores, cuyas contraseñas quedaron escritas en el código y se
# publicaron en el repositorio. Se desactivan si ya no son las configuradas.
CUENTAS_ANTERIORES = ("elopezu@unal.edu.co", "gestor@govstake.gov.co")


def _cuentas_configuradas():
    """Las dos cuentas de la plataforma salen de las variables de entorno."""
    from ..config import get_settings

    s = get_settings()
    return [
        {"email": s.ADMIN_EMAIL, "password": s.ADMIN_PASSWORD, "role": "admin",
         "nombre": "Administrador GOVStake"},
        {"email": s.ANALYST_EMAIL, "password": s.ANALYST_PASSWORD, "role": "viewer",
         "nombre": "Gestor GOVStake (solo lectura)"},
    ]


def seed_usuarios(db: Session) -> int:
    """Sincroniza las cuentas con ADMIN_* y ANALYST_* en cada arranque.

    - Crea la cuenta si no existe.
    - Si la contraseña configurada cambió, actualiza el hash (bcrypt) y quita
      cualquier bloqueo por intentos fallidos.
    - Desactiva las cuentas anteriores que ya no estén configuradas.
    Nunca guarda ni muestra contraseñas en texto plano. Devuelve cuántas
    cuentas creó o actualizó.
    """
    from ..models import Usuario
    from ..security import get_password_hash, verify_password

    cambios = 0
    configurados = set()
    for datos in _cuentas_configuradas():
        email = (datos["email"] or "").strip().strip('"').strip("'").lower()
        clave = (datos["password"] or "").strip().strip('"').strip("'")
        if not email or not clave:
            continue
        configurados.add(email)
        user = db.query(Usuario).filter(Usuario.email == email).first()
        if user is None:
            db.add(Usuario(email=email, nombre=datos["nombre"], password_hash=get_password_hash(clave),
                           role=datos["role"], activo=True))
            cambios += 1
            continue
        if not verify_password(clave, user.password_hash):
            user.password_hash = get_password_hash(clave)
            user.intentos_fallidos = 0
            user.bloqueado_hasta = None
            cambios += 1
        if user.role != datos["role"] or not user.activo:
            user.role, user.activo = datos["role"], True
            cambios += 1
    for email in CUENTAS_ANTERIORES:
        if email in configurados:
            continue
        viejo = db.query(Usuario).filter(Usuario.email == email, Usuario.activo == True).first()  # noqa: E712
        if viejo:
            viejo.activo = False
            cambios += 1
    if cambios:
        db.commit()
    return cambios


def reparar_variables_demo(db: Session) -> int:
    """Completa las variables en cero de los actores del caso piloto.

    Los actores demo se crearon antes de que existieran las columnas
    ``urgencia`` y ``frecuencia_intentos``, por lo que quedaron en cero y la
    clasificacion Mitchell del piloto salia falseada (0 actores definitivos).
    Esta funcion solo rellena los ceros de los actores demo cuyo nombre coincide
    con el seed: nunca sobrescribe un valor que el lider ya haya registrado.
    """
    reparados = 0
    for datos in ACTORES_DE_EJEMPLO:
        actor = db.query(Actor).filter(Actor.nombre == datos["nombre"]).first()
        if not actor:
            continue
        variables = actor.variables
        if not variables:
            variables = ActorVariables(actor_id=actor.id)
            db.add(variables)
            db.flush()
        cambios = False
        for clave, valor in datos.get("variables", {}).items():
            actual = getattr(variables, clave, None)
            if (actual is None or float(actual) == 0.0) and valor:
                setattr(variables, clave, float(valor))
                cambios = True
        if cambios:
            reparados += 1
    if reparados:
        db.commit()
    return reparados


def seed_actores_demo(db: Session) -> int:
    """Crea solo los actores demo que falten, sin duplicar los existentes."""
    creados = 0
    for datos in ACTORES_DE_EJEMPLO:
        if db.query(Actor).filter(Actor.nombre == datos["nombre"]).first():
            continue
        variables = dict(datos.get("variables", {}))
        actor = Actor(**{k: v for k, v in datos.items() if k != "variables"})
        db.add(actor)
        db.flush()
        actor.variables = ActorVariables(actor_id=actor.id, **variables)
        creados += 1
    if creados:
        db.commit()
    return creados


def seed_if_empty(db: Session) -> int:
    """Carga el caso piloto y repara sus variables. Es idempotente.

    Antes solo insertaba cuando la tabla estaba vacia; como los actores ya
    existian, nunca volvio a correr y las columnas nuevas quedaron en cero.
    Ahora crea lo que falte y rellena los ceros del seed, de modo que se puede
    invocar en cada arranque sin duplicar ni sobrescribir datos.
    """
    creados = seed_actores_demo(db)
    reparar_variables_demo(db)
    return creados