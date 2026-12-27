"""Guiones de los video tutoriales de GOVStake 360."""
import asyncio, json, re, sys, urllib.request
from grabador import grabar

API = "http://localhost:8002/api/v1"
WEB = "http://localhost:3002"
PLAT = "GOVStake 360"
SALIDA = sys.argv[1]
ENV = sys.argv[2]


def env(k):
    for line in open(ENV, encoding="utf-8"):
        if line.startswith(k + "="):
            return line.split("=", 1)[1].strip().strip('"')


def sesion(rol):
    email, clave = (env("ADMIN_EMAIL"), env("ADMIN_PASSWORD")) if rol == "admin" else (env("ANALYST_EMAIL"), env("ANALYST_PASSWORD"))
    r = urllib.request.Request(API + "/auth/login", data=json.dumps({"email": email, "password": clave}).encode(),
                               headers={"Content-Type": "application/json"}, method="POST")
    d = json.loads(urllib.request.urlopen(r).read())
    u = d["user"]
    return {"govstake_access_token": d["access_token"], "govstake_refresh_token": d["refresh_token"],
            "govstake_current_user": json.dumps({"id": u["email"], "email": u["email"], "name": u["name"], "role": u["role"]})}


def revalorar(nombre, cambios):
    """Guarda una nueva valoración de un actor en la copia local (para mostrar una alerta por cambio)."""
    tok = sesion("admin")["govstake_access_token"]
    def pedir(metodo, ruta, cuerpo=None):
        r = urllib.request.Request(API + ruta, method=metodo, data=json.dumps(cuerpo).encode() if cuerpo is not None else None,
                                   headers={"Content-Type": "application/json", "Authorization": f"Bearer {tok}"})
        return json.loads(urllib.request.urlopen(r).read() or b"null")
    actores = pedir("GET", "/actors?limit=200")
    actores = actores.get("items", actores) if isinstance(actores, dict) else actores
    actor = next(a for a in actores if a["nombre"] == nombre)
    pedir("PUT", f"/actors/{actor['id']}/variables", cambios)


GUIA = "section.gs-guia"
ENTENDIDO = "button:has-text('Entendido, plegar guía')"


async def mostrar_guia(t, nombre):
    """Recorre la guía de la sección (común a todos los videos)."""
    await t.di(f"Al entrar a {nombre}, arriba aparece la guía «¿Cómo funciona?». Resume qué hace la sección, con qué datos se arma y qué se necesita antes.",
               lambda: t.resaltar(GUIA), ver=["¿Cómo funciona"])
    await t.di("El recuadro naranja dice qué tiene que existir antes para que la sección muestre información. Abajo se explica qué puede hacer el usuario y qué el administrador.",
               lambda: t.resaltar(f"{GUIA} >> text=Qué se necesita antes"), ver=["Qué se necesita antes"])
    await t.di("Cuando ya la leíste, pulsa «Entendido» y la guía queda plegada. Puedes volver a abrirla cuando quieras.",
               lambda: t.clic(ENTENDIDO), t.quitar, ver=["ver la guía"])


# ---------------------------------------------------------------- guiones
def cierre_txt(siguiente):
    return f"Siguiente: {siguiente}"


async def dashboard(t):
    await t.ir("/login")
    await t.portada("Explicación paso a paso del ingreso y el Dashboard", "Cómo entrar y leer el tablero general", PLAT,
                    "Explicación paso a paso de cómo ingresar a GOVStake tres sesenta y cómo leer el Dashboard, la vista general de la plataforma.")
    await t.di("Primero eliges el tipo de acceso. El administrador tiene acceso completo: registra, valora y edita. El usuario tiene acceso de solo lectura: consulta, descarga reportes y responde el cuestionario de evaluación.",
               lambda: t.resaltar("button:has-text('Administrador')", 2.5), lambda: t.resaltar("button:has-text('Usuario')"), ver=["Acceso de solo lectura"])
    await t.di("En este ejemplo entramos como usuario. Escribimos el correo y la contraseña, y pulsamos ingresar.",
               lambda: t.clic("button:has-text('Usuario')"), lambda: t.escribir("#user", env("ANALYST_EMAIL")),
               lambda: t.escribir("#pass", env("ANALYST_PASSWORD")))
    await t.di("Listo, estamos dentro.", lambda: t.clic("button[type=submit]", espera=2.5))
    await t.page.wait_for_url("**/dashboard", timeout=15000)
    await t.esperar(1.5)
    await t.di("A la izquierda está el menú con todas las secciones. Cada una tiene su guía y su propio video tutorial.",
               lambda: t.resaltar("aside nav"), ver=["Matriz y Mapa"])
    await mostrar_guia(t, "el Dashboard")
    await t.di("Lo primero que conviene mirar es «Qué atender hoy»: una bandeja con lo urgente, como compromisos vencidos, alertas críticas o actores importantes sin contacto. Está ordenada por prioridad.",
               lambda: t.resaltar(t.tarjeta("Qué atender hoy")), ver=["Qué atender hoy"])
    await t.di("Puedes filtrarla por urgentes, atención o seguimiento. Cada tarjeta dice qué pasa, con qué actor, y tiene un botón que te lleva directo a resolverlo.",
               lambda: t.clic("button:has-text('Urgentes')"), lambda: t.esperar(1.5), lambda: t.clic("button:has-text('Todas')"))
    await t.di("Al lado, el resumen de la semana y las señales inusuales cuentan en palabras qué cambió. Y en «Pregúntale a AgentGD» puedes hacerle preguntas al asistente sobre los datos.",
               lambda: t.resaltar(t.tarjeta("Resumen de la semana")), ver=["Resumen de la semana"])
    await t.di("Bajando, el pulso de los últimos treinta días compara interacciones, valoraciones, compromisos y alertas con el periodo anterior.",
               lambda: t.resaltar(t.tarjeta("Interacciones · 30 días")), ver=["30 días"])
    await t.di("El ciclo de gestión resume las cuatro etapas: caracterizar, que es registrar actores; priorizar, que es valorarlos; relacionar, que es registrar las interacciones; y auditar, con compromisos y alertas.",
               lambda: t.resaltar(t.tarjeta("Ciclo de gestión de grupos de interés")), ver=["Caracterizar"])
    await t.di("Debajo están los indicadores clave: actores registrados y cuántos faltan por valorar, el índice de relacionamiento de cero a cien, los stakeholders definitivos, los compromisos pendientes y las alertas sin leer.",
               lambda: t.resaltar(t.tarjeta("Índice de relacionamiento")), ver=["Índice de relacionamiento"])
    await t.di("La clasificación Mitchell muestra cuántos actores son definitivos, expectantes o latentes. Los que dicen «sin valorar» todavía no tienen la calificación del administrador; no es una nota, es el punto de partida.",
               lambda: t.resaltar(t.tarjeta("Clasificación de grupos de interés")), ver=["Sin valorar"])
    await t.di("El semáforo de riesgo combina el riesgo de conflicto, la urgencia, los compromisos vencidos y el tiempo sin contacto, y ordena a los actores de mayor a menor riesgo.",
               lambda: t.resaltar(t.tarjeta("Semáforo de riesgo")), ver=["Semáforo de riesgo"])
    await t.di("También verás los actores por departamento en el mapa de Colombia y la voz ciudadana, que comparará la percepción de la ciudadanía con la institucional cuando haya valoraciones del piloto.",
               lambda: t.resaltar(t.tarjeta("Actores por departamento")), ver=["Actores por departamento"])
    await t.arriba()
    await t.di("Por último, el botón «Informe PDF» abre el informe ejecutivo listo para imprimir o guardar como PDF.",
               lambda: t.resaltar("button:has-text('Informe PDF'), a:has-text('Informe PDF')"), ver=["Informe PDF"])
    await fondo_dashboard(t)
    await t.cierre(PLAT, cierre_txt("la sección Actores"), "Así se lee el Dashboard. En el siguiente video verás cómo se registran y se valoran los actores.")


async def fundamentos(t):
    await t.ir("/modelo")
    await t.portada("Explicación paso a paso de los Fundamentos", "La teoría detrás de GOVStake 360", PLAT,
                    "Explicación paso a paso de la sección Fundamentos: la teoría en la que se basa GOVStake tres sesenta.")
    await mostrar_guia(t, "Fundamentos")
    await t.di("Aquí se explica qué es GOVStake: convierte la percepción del líder sobre sus grupos de interés en una jerarquía de atención, una recomendación de liderazgo y un registro auditable.",
               lambda: t.resaltar("text=Qué es GOVStake 360"), ver=["Qué es GOVStake 360"])
    await t.di("El trabajo se organiza en cuatro etapas: caracterizar, priorizar, relacionar y auditar. Son las mismas que verás en el Dashboard.",
               lambda: t.resaltar(t.tarjeta("Caracterizar")), ver=["Priorizar"])
    await t.di("El modelo SLX, de Katz y Kahn, explica cómo una expectativa se convierte en conducta: expectativas del papel, papel transmitido, papel recibido y conducta. Cada paso dice qué dato de GOVStake lo alimenta.",
               lambda: t.resaltar("text=Cómo se convierte una expectativa en conducta"), lambda: t.bajar(250), ver=["Papel transmitido"])
    await t.di("La calculadora de relevancia es la parte práctica. Cada atributo, poder, legitimidad y urgencia, se califica en cuatro niveles: nula, baja, media o alta.",
               lambda: t.resaltar("text=Calculadora de relevancia"), ver=["Calculadora de relevancia"])
    await t.di("Al cambiar un nivel, la calculadora recalcula la relevancia con los pesos del modelo: el poder pesa cuarenta y tres por ciento, la legitimidad treinta y tres, y la urgencia veintitrés.",
               lambda: t.clic(t.tarjeta("Calculadora de relevancia").get_by_role("button", name="Alta").first), lambda: t.esperar(1.2),
               lambda: t.clic(t.tarjeta("Calculadora de relevancia").get_by_role("button", name="Baja").nth(1)))
    await t.di("El resultado es el código PLU, por ejemplo tres, uno, dos, el tipo de stakeholder según Mitchell y la expresión de liderazgo sugerida. Es exactamente el mismo cálculo que usa la plataforma con los actores reales.",
               lambda: t.bajar(350))
    await t.di("Más abajo encontrarás la tabla de los casos posibles, la metodología en cinco etapas y el simulador de ponderación. Conviene leer esta sección antes de valorar actores.",
               lambda: t.bajar(900, 18))
    await fondo_fundamentos(t)
    await t.cierre(PLAT, cierre_txt("la sección Actores"), "Esos son los fundamentos. En el siguiente video verás cómo se registran y se valoran los actores.")


async def actores(t):
    await t.ir("/actores")
    await t.portada("Explicación paso a paso de Actores", "Cómo se registran y se valoran los grupos de interés", PLAT,
                    "Explicación paso a paso de la sección Actores: dónde se registran los grupos de interés y dónde el administrador los valora. Todo lo demás de la plataforma sale de aquí.")
    await mostrar_guia(t, "Actores")
    await t.di("La tabla muestra cada actor con su origen, su tipo, su prioridad, su clasificación Mitchell y su índice. Puedes buscar por nombre o filtrar por tipo de actor.",
               lambda: t.resaltar("table"), ver=["Mitchell"])
    await t.di("Fíjate en las entidades que llegan de Interoperabilidad X-Road, como la Presidencia de la República: dicen «sin valoración del líder». Existen, pero todavía no entran a la matriz, a Mitchell ni a los reportes.",
               lambda: t.escribir("input[placeholder^='Buscar actor']", "Presidencia"), lambda: t.esperar(1),
               lambda: t.resaltar("tr:has-text('Presidencia de la República')"), ver=["Sin valoración del líder"])
    await t.di("Vamos a valorarla. Como administrador, pulsamos «Valorar».",
               lambda: t.clic("tr:has-text('Presidencia de la República') >> text=Valorar", espera=1.2), ver=["Variables de análisis"])
    await t.di("Poder, legitimidad, urgencia y frecuencia de intentos de influencia se califican con la escala de Mitchell: nula, baja, media o alta.",
               lambda: t.resaltar("label:has-text('Poder')"))
    await t.di("La Presidencia tiene poder alto, legitimidad alta y urgencia media.",
               lambda: t.elegir("label:has-text('Poder:') select", etiqueta="Alta"),
               lambda: t.elegir("label:has-text('Legitimidad:') select", etiqueta="Alta"),
               lambda: t.elegir("label:has-text('Urgencia:') select", etiqueta="Media"))
    await t.di("Las demás variables van de cero a cien con una barra: influencia, interés, posición frente al proyecto, riesgo de conflicto y otras. Movemos la influencia y el interés.",
               lambda: t.resaltar("label:has-text('Influencia:')"),
               lambda: t.page.locator("label:has-text('Influencia:') input[type=range]").fill("85"),
               lambda: t.page.locator("label:has-text('Interés:') input[type=range]").fill("70"),
               lambda: t.page.locator("label:has-text('Posición:') input[type=range]").fill("65"))
    await t.di("Opcionalmente se puede usar la ponderación por apareamiento: diez puntos por cada pareja de atributos. Si se deja desmarcada, se usan los pesos de referencia del modelo.",
               lambda: t.resaltar("text=Ponderación por apareamiento"))
    await t.di("Pulsamos «Guardar valoración». Al guardar se recalculan la matriz, la clasificación Mitchell y las alertas.",
               lambda: t.clic("button:has-text('GUARDAR VALORACIÓN')", espera=2))
    await t.di("Ahora la Presidencia ya tiene prioridad, código PLU y clasificación. Desde este momento aparece en todas las secciones.",
               lambda: t.resaltar("tr:has-text('Presidencia de la República')"))
    async def abrir_historial():
        await t.esperar(0.8)
        boton = "button[aria-label='Historial de Presidencia de la República']"
        await t.clic(boton, espera=1.2)
        if not await t.page.locator("[role=dialog]").count():
            await t.page.locator(boton).click()
        await t.page.locator("[role=dialog]").wait_for(timeout=5000)
        await t.esperar(1.5)
    await t.di("El ícono del reloj abre el historial del actor: sus valoraciones, interacciones y compromisos en el tiempo.",
               abrir_historial)
    await t.page.keyboard.press("Escape")
    await t.esperar(0.5)
    await t.di("Con «Nuevo actor» el administrador registra uno nuevo: nombre, tipo, institución, ubicación y contacto. El usuario, en cambio, ve esta sección en solo lectura y pulsa «Ver variables».",
               lambda: t.resaltar("button:has-text('Nuevo actor')"))
    await fondo_actores(t)
    await t.cierre(PLAT, cierre_txt("la Matriz y Mapa"), "Así se registran y se valoran los actores. En el siguiente video verás la Matriz y Mapa.")


async def matriz(t):
    await t.ir("/matriz")
    await t.portada("Explicación paso a paso de la Matriz y Mapa", "Cómo se priorizan los actores", PLAT,
                    "Explicación paso a paso de la Matriz y Mapa de GOVStake tres sesenta: dónde se ve qué actores conviene atender primero.")
    await mostrar_guia(t, "Matriz y Mapa")
    await t.di("Las tarjetas de arriba cuentan los actores registrados y cuántos tienen prioridad alta, que significa gestión inmediata, y prioridad media, que es seguimiento cercano.",
               lambda: t.resaltar(t.tarjeta("Prioridad alta")), ver=["Prioridad alta"])
    await t.di("La prioridad sale del índice de priorización, de cero a cien: es el promedio del poder, la legitimidad, la influencia y el interés que el administrador registró al valorar al actor. Setenta y cinco o más es alta; de cincuenta a setenta y cuatro, media; de veinticinco a cuarenta y nueve, baja; y menos, monitoreo.")
    await t.di("La composición por prioridad muestra cuántos actores hay en cada nivel, y la distribución por tipo, de qué clase son.",
               lambda: t.resaltar(t.tarjeta("Composición por prioridad")), ver=["Composición por prioridad"])
    await t.di("Este bloque muestra cuántos actores ya están valorados y cuántos faltan. Los que no tienen valoración quedan en monitoreo, sin percepción del líder.",
               lambda: t.resaltar(t.tarjeta("Cobertura de evaluación")), ver=["Cobertura de evaluación"])
    await t.di("El mapa dinámico responde una pregunta: ¿a quién debo gestionar de cerca? Cada burbuja es un actor. Hacia la derecha tiene más poder, hacia arriba más interés, y su tamaño indica su influencia.",
               lambda: t.resaltar(t.tarjeta("A quién debo gestionar de cerca")), ver=["Gestionar de cerca"])
    await t.di("Los cuatro cuadrantes dicen qué hacer: gestionar de cerca, mantener satisfechos, mantener informados o solo monitorear. Si pasas el cursor por una burbuja, ves el detalle del actor.",
               lambda: t.pasar("[role=button][aria-label^='Alcaldía de Tunja']", 2.5),
               lambda: t.pasar("[role=button][aria-label^='Veeduría Ciudadana']", 2))
    await t.di("Con estos botones cambias la pregunta del mapa, por ejemplo poder contra legitimidad: ¿quién tiene autoridad reconocida?",
               lambda: t.clic("button:has-text('Poder × Legitimidad')", espera=2), ver=["autoridad reconocida"])
    await t.di("Más abajo, la tabla de la matriz de priorización lista a cada actor con su índice y su nivel. Puedes buscar por nombre y ordenar.",
               lambda: t.resaltar(t.tarjeta("Matriz de priorización")), ver=["Matriz de priorización"])
    await t.di("Recuerda: para cambiar la prioridad de un actor no se edita la matriz; el administrador cambia su valoración en la sección Actores, y la matriz se recalcula sola.")
    await fondo_matriz(t)
    await t.cierre(PLAT, cierre_txt("la clasificación Mitchell"), "Así funciona la Matriz y Mapa. En el siguiente video verás la clasificación Mitchell.")


async def mitchell(t):
    await t.ir("/mitchell")
    await t.portada("Explicación paso a paso de la clasificación Mitchell", "Poder, legitimidad y urgencia de cada actor", PLAT,
                    "Explicación paso a paso de la clasificación Mitchell: cómo GOVStake decide qué tan relevante es cada actor y qué estilo de liderazgo conviene usar con él.")
    await mostrar_guia(t, "Mitchell")
    await t.di("Las tarjetas cuentan los tipos de stakeholder. Definitivo reúne los tres atributos: poder, legitimidad y urgencia. Expectante tiene dos, latente uno, y no relevante ninguno o todavía no está valorado.",
               lambda: t.resaltar(t.tarjeta("Definitivos")), ver=["Definitivos"])
    await t.di("El criterio: un atributo está presente cuando su nivel es al menos bajo. Y la relevancia pondera los tres: poder cuarenta y tres por ciento, legitimidad treinta y tres, urgencia veintitrés.",
               lambda: t.resaltar(t.tarjeta("Criterio de clasificación")), ver=["Criterio de clasificación"])
    await t.di("En la matriz Mitchell por actor cada fila muestra el código PLU, por ejemplo tres, tres, dos: poder tres, legitimidad tres y urgencia dos.",
               lambda: t.resaltar(t.tarjeta("Matriz Mitchell por actor")), ver=["Matriz Mitchell por actor"])
    await t.di("Luego, la relevancia de cero a tres y su rango, la clasificación y la expresión de liderazgo sugerida: autocracia, consulta, decisión conjunta o delegación, con un porcentaje de confianza. Es una recomendación; el líder decide.",
               lambda: t.resaltar("tr:has-text('Presidencia de la República')"), ver=["Expresión sugerida"])
    await t.di("Los actores que aún no tienen valoración aparecen como sin valoración y no reciben recomendación, para no inventar una percepción que nadie registró.",
               lambda: t.bajar(400))
    await t.arriba()
    await t.di("Arriba está el estado de la sincronización con el catálogo de entidades públicas de X-Road. Se hace sola cada veinticuatro horas, y el administrador puede forzarla con «Sincronizar ahora». Las entidades nuevas llegan sin valorar.",
               lambda: t.resaltar("text=Entidades públicas:"), ver=["Entidades públicas"])
    await fondo_mitchell(t)
    await t.cierre(PLAT, cierre_txt("Compromisos"), "Así se lee la clasificación Mitchell. En el siguiente video verás cómo se registran los compromisos.")


async def compromisos(t):
    await t.ir("/compromisos")
    await t.portada("Explicación paso a paso de Compromisos", "Lo que la entidad acordó con cada actor", PLAT,
                    "Explicación paso a paso de la sección Compromisos: aquí se lleva la cuenta de lo que la entidad acordó con cada actor, con su fecha límite y su estado.")
    await mostrar_guia(t, "Compromisos")
    await t.di("Los filtros de arriba separan los compromisos por estado: pendiente, en progreso, cumplido o cancelado. Y «Vencidos» muestra los que pasaron su fecha límite sin cumplirse.",
               lambda: t.clic("button:has-text('Vencidos')", espera=1.5), ver=["Vencido"])
    await t.di("Este compromiso con la veeduría está vencido: por eso también genera una alerta crítica y aparece en «Qué atender hoy» del Dashboard.",
               lambda: t.resaltar(t.tarjeta("Entregar informe de avance")))
    await t.clic("button:has-text('Todos')")
    await t.di("Vamos a registrar uno nuevo. Como administrador, pulsamos «Nuevo compromiso».",
               lambda: t.clic("button:has-text('Nuevo compromiso')", espera=1), ver=["Nuevo compromiso"])
    modal = "form, [role=dialog]"
    await t.di("Elegimos el actor, escribimos qué se acordó, y ponemos la prioridad y la fecha límite.",
               lambda: t.elegir("form select >> nth=0", etiqueta="Presidencia de la República"),
               lambda: t.escribir("input[placeholder='Qué se acordó']", "Socializar el plan de interoperabilidad"),
               lambda: t.elegir("form select >> nth=2", etiqueta="Alta"),
               lambda: t.page.locator("form input[type=date]").nth(1).fill("2027-02-15"))
    await t.di("Y guardamos. El compromiso queda pendiente hasta que se cumpla.",
               lambda: t.clic("form button[type=submit]", espera=1.5), ver=["Socializar el plan de interoperabilidad"])
    await t.di("A medida que se avanza, se cambia su estado desde «Cambiar estado». Al marcarlo como cumplido, además, se alimenta el modelo de aprendizaje del Dashboard, que aprende qué compromisos suelen cumplirse a tiempo.",
               lambda: t.resaltar(t.tarjeta("Socializar el plan de interoperabilidad")))
    await t.di("El usuario ve este historial en solo lectura; crear, cambiar de estado y eliminar compromisos es tarea del administrador.")
    await fondo_compromisos(t)
    await t.cierre(PLAT, cierre_txt("Relacionamiento"), "Así se registran los compromisos. En el siguiente video verás la bitácora de relacionamiento.")


async def relacionamientos(t):
    await t.ir("/relacionamientos")
    await t.portada("Explicación paso a paso de Relacionamiento", "La bitácora de cada contacto con un actor", PLAT,
                    "Explicación paso a paso de la sección Relacionamiento: la bitácora donde queda cada contacto con un actor, qué se trató, por qué canal y qué resultó.")
    await mostrar_guia(t, "Relacionamiento")
    await t.di("Cada tarjeta es una interacción: el tipo, como reunión, audiencia pública, consulta o correo; la fecha, el actor, el tema y el resultado.",
               lambda: t.resaltar(t.tarjeta("Reunión de seguimiento al plan de movilidad")), ver=["Resultado"])
    await t.di("Con este selector ves solo la historia de la relación con un actor.",
               lambda: t.elegir("select >> nth=0", etiqueta="Veeduría Ciudadana Tunja Transparente"), lambda: t.esperar(1.2),
               lambda: t.page.locator("select").first.select_option(""))
    await t.di("Para registrar un contacto, el administrador pulsa «Nuevo registro».",
               lambda: t.clic("button:has-text('Nuevo registro')", espera=1), ver=["Nueva interacción"])
    await t.di("Elige el actor y el tipo de interacción, describe qué se trató y qué resultó. Si no pone fecha, se usa la de hoy.",
               lambda: t.elegir("form select >> nth=0", etiqueta="Presidencia de la República"),
               lambda: t.elegir("form select >> nth=1", etiqueta="Mesa técnica"),
               lambda: t.escribir("form textarea >> nth=0", "Mesa técnica sobre el intercambio de datos con X-Road"))
    await t.di("Y guarda.",
               lambda: t.clic("form button[type=submit]", espera=1.5), ver=["Mesa técnica sobre el intercambio de datos"])
    await t.di("Estas interacciones marcan el último contacto con cada actor, que usan el semáforo de riesgo y la bandeja «Qué atender hoy» del Dashboard. Por eso conviene registrarlas justo después de cada contacto.")
    await fondo_relacionamientos(t)
    await t.cierre(PLAT, cierre_txt("Alertas"), "Así se lleva la bitácora de relacionamiento. En el siguiente video verás las alertas.")


async def alertas(t):
    revalorar("Medios regionales de Boyacá", {"posicion": 32})  # 55 -> 32: alerta por cambio de posición
    await t.ir("/alertas")
    await t.portada("Explicación paso a paso de Alertas", "Qué actores requieren atención", PLAT,
                    "Explicación paso a paso de la sección Alertas: avisos automáticos de qué actores requieren atención, para no tener que revisarlos uno por uno.")
    await mostrar_guia(t, "Alertas")
    await t.di("Cada alerta tiene un nivel: crítica, atención o informativa; el motivo, el actor y la fecha. Conviene atender primero las críticas.",
               lambda: t.resaltar(t.tarjeta("Alto riesgo de conflicto")), ver=["Crítica"])
    await t.di("Salen de reglas sobre la valoración: riesgo de conflicto alto o moderado, posición desfavorable, baja participación, alta urgencia o mucha frecuencia de intentos de influencia. También de los cambios entre una valoración y la siguiente, y de los compromisos vencidos.",
               lambda: t.resaltar(t.tarjeta("Compromiso vencido")))
    await t.di("Se generan solas al guardar una valoración. El botón «Revisar ahora» evalúa de nuevo a todos los actores valorados, por ejemplo después de valorar varios.",
               lambda: t.clic("button:has-text('Revisar ahora')", espera=2))
    await t.di("Cuando revisas una alerta, la marcas como leída, una por una o todas a la vez con «Marcar todas». La pestaña «Pendientes» muestra solo las que faltan.",
               lambda: t.clic(t.page.get_by_role("button", name="Leída").first, espera=1.2), lambda: t.resaltar("button:has-text('Marcar todas')"))
    await t.di("El usuario ve las alertas; revisar y marcarlas como leídas lo hace el administrador.")
    await fondo_alertas(t)
    await t.cierre(PLAT, cierre_txt("el Protocolo de participación"), "Así funcionan las alertas. En el siguiente video verás el protocolo de participación.")


async def protocolo(t):
    await t.ir("/protocolo")
    await t.portada("Explicación paso a paso del Protocolo", "Cómo relacionarse con cada actor", PLAT,
                    "Explicación paso a paso del Protocolo de participación: dice cómo relacionarse con cada actor, por qué canales, con qué frecuencia y qué cuidar.")
    await mostrar_guia(t, "Protocolo")
    await t.di("Arriba eliges un actor para ver su protocolo personalizado. Elegimos la Veeduría Ciudadana.",
               lambda: t.elegir("select >> nth=0", etiqueta="Veeduría Ciudadana Tunja Transparente · Veedurías"), lambda: t.esperar(1.5))
    await t.di("El protocolo base depende del tipo de actor: su nivel de incidencia, los canales recomendados, la frecuencia, el formato y los indicadores de seguimiento.",
               lambda: t.resaltar(t.tarjeta("Protocolo personalizado por actor")))
    await t.di("Y como este actor está valorado, aparecen los ajustes según su valoración: por ejemplo, más cercanía y mediación porque tiene un riesgo de conflicto alto. Si el actor no estuviera valorado, solo verías el protocolo base.",
               lambda: t.resaltar("text=Ajustes según su valoración"), ver=["Ajustes según su valoración"])
    await t.di("Más abajo están los protocolos de referencia de todos los tipos de actor: ciudadanía, organizaciones, veedurías, concejo, medios, universidades y entidades públicas.",
               lambda: t.bajar(700, 14))
    await t.di("Úsalo al planear la siguiente interacción, y después regístrala en Relacionamiento.")
    await fondo_protocolo(t)
    await t.cierre(PLAT, cierre_txt("Reportes"), "Así se usa el protocolo. En el siguiente video verás los reportes.")


async def reportes(t):
    await t.ir("/reportes")
    await t.portada("Explicación paso a paso de Reportes", "La información lista para decidir y descargar", PLAT,
                    "Explicación paso a paso de la sección Reportes: reúne la información para tomar decisiones y la deja lista para descargar.")
    await mostrar_guia(t, "Reportes")
    await t.di("El resumen ejecutivo cuenta los actores registrados, los valorados, los que faltan por valorar y los de riesgo de conflicto alto, con su distribución por prioridad y por tipo Mitchell.",
               lambda: t.resaltar(t.tarjeta("Resumen ejecutivo")), ver=["Resumen ejecutivo"])
    await t.di("Las recomendaciones accionables dicen qué hacer, con qué prioridad y con qué actores: por ejemplo, gestionar los de prioridad alta, desescalar los de alto riesgo o valorar los que aún no tienen percepción.",
               lambda: t.resaltar(t.tarjeta("Recomendaciones accionables")), ver=["Recomendaciones accionables"])
    await t.di("El reporte detallado por actor muestra su tipo Mitchell, su prioridad, su índice de relacionamiento y su riesgo de conflicto. Los actores sin valorar quedan fuera hasta que tengan valoración.",
               lambda: t.resaltar(t.tarjeta("Reporte detallado por actor")), ver=["Reporte detallado por actor"])
    await t.arriba()
    await t.di("Arriba están las descargas: «Resumen» baja el resumen en texto, y «Reporte por actor» baja la tabla en un archivo CSV que se abre en Excel.",
               lambda: t.resaltar("button:has-text('Resumen')", 2), lambda: t.clic("button:has-text('Reporte por actor')", espera=1.5))
    await t.di("Y si necesitas un PDF, el informe ejecutivo imprimible está en el Dashboard, botón «Informe PDF». Tanto el usuario como el administrador pueden consultar y descargar los reportes.")
    await fondo_reportes(t)
    await t.cierre(PLAT, cierre_txt("Evaluar actores"), "Así se usan los reportes. En el siguiente video verás cómo responder el cuestionario de evaluación de actores.")


async def evaluar(t):
    await t.ir("/evaluacion")
    await t.portada("Explicación paso a paso de Evaluar actores", "El cuestionario «Liderazgo y Grupos de Interés»", PLAT,
                    "Explicación paso a paso de Evaluar actores: el cuestionario Liderazgo y Grupos de Interés, que cualquier persona con cuenta puede responder.")
    await mostrar_guia(t, "Evaluar actores")
    await t.di("El cuestionario tiene seis pasos: tus datos, tu cargo, liderazgo, instrucciones, evaluar actores, y revisar y guardar.",
               lambda: t.resaltar("ol[aria-label='Pasos del cuestionario']"), ver=["Revisar y guardar"])
    await t.di("En el primer paso dices si respondes como persona natural o jurídica, y escribes tu nombre, sexo, correo y situación laboral. La fecha se pone sola.",
               lambda: t.escribir("#nombre", "Laura Gómez"), lambda: t.elegir("#sexo", etiqueta="Mujer"),
               lambda: t.escribir("#email", "laura.gomez@ejemplo.co"))
    await t.di("El correo sirve para enviarte la confirmación. Elegimos la situación laboral y el cargo.",
               lambda: t.clic("#situacion", espera=0.2), lambda: t.page.locator("#situacion").select_option(index=2),
               lambda: t.escribir("#cargo", "Profesional especializada"))
    await t.di("Con «Adicionar estudio» y «Adicionar cargo» registras tus estudios y cargos anteriores, y la plataforma suma el tiempo de servicio.",
               lambda: t.escribir("input[aria-label='Título']", "Administración pública"), lambda: t.resaltar("button:has-text('Adicionar estudio')", 1.8),
               lambda: t.resaltar("button:has-text('Adicionar cargo')"))
    await t.di("La distancia jerárquica dice cuántos niveles te separan del más alto directivo de tu organización. Cada opción trae ejemplos.",
               lambda: t.resaltar("legend:has-text('Distancia jerárquica')"),
               lambda: t.clic(t.page.locator("input[name=distancia]").nth(2)))
    await t.di("Pulsamos «Siguiente». Los pasos de perfil del cargo y liderazgo situacional son opcionales: se pueden responder u omitir.",
               lambda: t.clic("button:has-text('Siguiente')", espera=1.2), ver=["Perfil de su cargo"])
    await t.di("Este es el perfil del cargo. Lo omitimos para ir al grano.", lambda: t.clic("button:has-text('Omitir esta sección')", espera=1.2))
    await t.di("Este es el liderazgo situacional, con doce situaciones. También lo omitimos.",
               lambda: t.resaltar("legend:has-text('Situación 1')"), lambda: t.clic("button:has-text('Omitir esta sección')", espera=1.2))
    await t.di("Las instrucciones explican qué significa cada atributo: poder, legitimidad, urgencia y frecuencia de intentos de influencia, y la escala de cero a tres.",
               ver=["Instrucciones"])
    await t.clic("button:has-text('Siguiente')", espera=1.2)
    await t.di("Ahora eliges los actores que vas a evaluar. Buscamos la Presidencia de la República y pulsamos «Evaluar».",
               lambda: t.escribir("input[aria-label='Buscar actor']", "Presidencia"),
               lambda: t.clic("li:has-text('Presidencia de la República') button:has-text('Evaluar')", espera=1.2), ver=["Faltan"])
    await t.di("Cada actor trae sus ramas según su tipo. En cada rama calificas poder, legitimidad, urgencia y frecuencia, de cero a tres: tres es alta y cero, nula.",
               lambda: t.resaltar("table"))

    async def calificar_todo():
        grupos = t.page.locator("[role=radiogroup][aria-label*=':']")
        n = await grupos.count()
        valores = ["3", "3", "2", "1", "2", "3", "2", "2", "3", "2", "1", "2"]
        for i in range(n):
            g = grupos.nth(i)
            v = valores[i % len(valores)]
            if i < 4:
                await t.clic(g.locator(f"button[title$='({v})']"), espera=0.25)
            else:
                await g.locator(f"button[title$='({v})']").click()
                await asyncio.sleep(0.04)
    await t.di("Calificamos todas las ramas. El contador de arriba dice cuántas calificaciones faltan; cuando llega a cero, dice «Completo».",
               calificar_todo, ver=["Completo"])
    await t.clic("button:has-text('Siguiente')", espera=1.2)
    await t.di("En el último paso revisas el resumen y autorizas el tratamiento de tus datos. Tus datos personales solo los ve el administrador; los demás ven resultados anónimos.",
               lambda: t.clic("input[type=checkbox] >> nth=-1"), ver=["Revisar y guardar"])
    await t.di("Pulsamos «Guardar evaluación» y la plataforma pregunta si estás seguro.",
               lambda: t.clic("button:has-text('Guardar evaluación')", espera=1), ver=["¿Estás seguro"])
    await t.di("Confirmamos. Tu encuesta podrás editarla cuando pasen veinticuatro horas.",
               lambda: t.clic("button:has-text('Sí, guardar')", espera=2.5))
    await fondo_evaluar(t)
    await t.cierre(PLAT, cierre_txt("los resultados de la evaluación"), "Así se responde el cuestionario. En el siguiente video verás cómo se leen los resultados.")


async def resultados(t):
    await t.ir("/evaluacion/resultados")
    await t.portada("Explicación paso a paso de los Resultados de la evaluación", "El promedio de todas las encuestas", PLAT,
                    "Explicación paso a paso de los resultados de la evaluación: aquí se ve el promedio de todas las personas que evaluaron cada actor.")
    await mostrar_guia(t, "los Resultados")
    await t.di("La pestaña de resultados anónimos muestra, por actor, el promedio de poder, legitimidad, urgencia y frecuencia, y con esos promedios su clasificación Mitchell, su relevancia y el liderazgo sugerido.",
               lambda: t.resaltar(t.tarjeta("Presidencia de la República")), ver=["Presidencia de la República"])
    await t.di("Al abrir un actor ves el detalle de cada rama.",
               lambda: t.clic(t.page.get_by_text("Presidencia de la República").first, espera=1.5))
    await t.bajar(400)
    await t.di("También aparecen el perfil del cargo y los estilos de liderazgo agregados. Los datos demográficos solo se muestran cuando hay al menos tres encuestas, para proteger el anonimato.")
    await t.arriba()
    await t.di("En «Mis encuestas» ves las tuyas y, pasadas veinticuatro horas, puedes editarlas.",
               lambda: t.clic("button:has-text('Mis encuestas')", espera=1.5))
    await t.di("Los resultados se actualizan solos cada cinco minutos, o con «Actualizar ahora». Y «Descargar PDF» guarda la vista.",
               lambda: t.resaltar("button:has-text('Actualizar ahora')"))
    await t.di("El usuario ve resultados anónimos, sin nombres ni correos. El administrador, además, tiene la pestaña «Respuestas de usuarios» con los datos de cada persona que respondió.")
    await fondo_resultados(t)
    await t.cierre(PLAT, cierre_txt("Validar la plataforma"), "Así se leen los resultados. En el siguiente video verás cómo validar la plataforma.")


async def marcar_todas(t):
    """Responde las 18 afirmaciones: criterios en 4 y SUS como lo haría alguien satisfecho."""
    claves = [f"{l}{n}" for l in "uctv" for n in (1, 2)] + [f"s{n}" for n in range(1, 11)]
    for clave in claves:
        valor = 4 if not clave.startswith("s") else (4 if int(clave[1:]) % 2 else 2)
        await t.page.locator(f"input[name='{clave}'][value='{valor}']").locator("..").click()
        await asyncio.sleep(0.12)


async def validacion(t):
    await t.ir("/validacion")
    await t.portada("Explicación paso a paso de Validar la plataforma", "Utilidad, claridad, trazabilidad y valor para decidir", PLAT,
                    "Explicación paso a paso de Validar la plataforma: un cuestionario corto para calificar qué tan útil, clara y trazable es GOVStake tres sesenta.")
    await mostrar_guia(t, "Validar la plataforma")
    await t.di("Primero eliges el perfil desde el que usas la plataforma. No se pide el nombre: solo se guarda la cuenta, para que puedas editar tu respuesta.",
               lambda: t.page.select_option("#perfil", "estudiante"), lambda: t.resaltar("#perfil"), ver=["Desde qué perfil"])
    await t.di("Luego vienen los cuatro criterios que pide el PAE: utilidad, claridad, trazabilidad y valor para la toma de decisiones. Cada uno tiene dos afirmaciones, de uno, muy en desacuerdo, a cinco, muy de acuerdo.",
               lambda: t.resaltar(t.page.locator("fieldset").first), ver=["Utilidad", "Trazabilidad"])
    await t.di("Después, las diez afirmaciones de la escala de usabilidad SUS, un instrumento estándar. Algunas están en negativo a propósito, para que se lean con atención.",
               lambda: marcar_todas(t), ver=["Usabilidad (escala SUS)"])
    await t.bajar(4000)
    await t.di("Al final puedes dejar un comentario, autorizas el uso anónimo de tus respuestas y envías.",
               lambda: t.clic(t.page.get_by_label("Autorizo usar mis respuestas")), lambda: t.clic("button:has-text('Enviar validación')", espera=2),
               ver=["Gracias"])
    await t.arriba()
    await t.di("Quedó guardada. En «Resultados» se ve el consolidado de todas las personas: cuántas validaron y el puntaje de usabilidad de cero a cien.",
               lambda: t.resaltar(t.tarjeta("Personas que validaron")), ver=["Personas que validaron", "Usabilidad (SUS"])
    await t.di("Debajo, el puntaje de cada criterio del PAE y el promedio de cada afirmación. Puedes volver a «Mi validación» y editarla cuando quieras.",
               lambda: t.resaltar(t.tarjeta("Criterios del PAE")), ver=["Criterios del PAE"])
    await t.di("El usuario responde y ve los resultados agregados. El administrador, además, lee los comentarios libres.")
    await fondo_validacion(t)
    await t.cierre(PLAT, "Fin de los tutoriales de GOVStake 360", "Con esto terminas el recorrido por GOVStake tres sesenta. Recuerda que cada sección tiene su guía y su video.")


# ------------------------------------------------- parte 2: a fondo (de dónde sale cada dato)
async def a_fondo(t, nombre, voz):
    await t.seccion("Parte 2 · A fondo", f"De dónde sale cada dato de {nombre}", PLAT, voz)


async def fondo_dashboard(t):
    await a_fondo(t, "el Dashboard", "Parte dos, a fondo. Ahora vamos a ver de dónde sale cada número del Dashboard: quién registra el dato, qué fórmula o regla lo transforma y dónde aparece.")
    await t.pizarra("¿De dónde sale cada dato del Dashboard?", [
        ("1. El **administrador** registra los actores, o llegan solos desde Interoperabilidad X-Road cada 24 horas",
         "Todo empieza con los actores. El administrador los registra a mano, o llegan solos desde la plataforma de Interoperabilidad X-Road, que se sincroniza cada veinticuatro horas. Los que llegan así entran sin valoración."),
        ("2. El **administrador** los valora: poder, legitimidad, urgencia, frecuencia y otras variables de 0 a 100",
         "Luego el administrador valora a cada actor: poder, legitimidad, urgencia y frecuencia de intentos de influencia, más otras variables de cero a cien, como interés, influencia, posición, riesgo de conflicto y participación. Solo el administrador califica."),
        ("3. **Fórmulas**: índice de priorización, relevancia de Mitchell e índice de relacionamiento",
         "Con esa valoración, la plataforma calcula tres fórmulas: el índice de priorización, la relevancia de Mitchell y el índice de relacionamiento."),
        ("4. **Bitácora y compromisos**: fecha del último contacto, compromisos abiertos y vencidos",
         "Aparte, la bitácora de relacionamiento y los compromisos aportan fechas: cuándo fue el último contacto con cada actor, y qué compromisos siguen abiertos o ya vencieron."),
        ("5. **Reglas automáticas**: alertas, «Qué atender hoy», semáforo de riesgo y señales inusuales",
         "Sobre todo eso corren reglas automáticas, que producen las alertas, la bandeja Qué atender hoy, el semáforo de riesgo y las señales inusuales."),
        ("6. Las **encuestas** de los usuarios van aparte, a «Resultados»: no cambian la valoración",
         "Ojo: las encuestas que responden los usuarios no cambian esa valoración. Van por aparte, a Resultados de la evaluación."),
    ])
    await t.pizarra("¿Quién decide qué aparece en «Qué atender hoy»?", [
        ("**Crítico** · compromiso vencido, o alerta crítica sin leer",
         "La bandeja Qué atender hoy no la llena nadie a mano. Pone un aviso crítico cuando un compromiso está vencido o cuando hay una alerta crítica sin leer."),
        ("**Atención** · compromiso que vence en 7 días o menos",
         "Pone un aviso de atención cuando un compromiso vence en siete días o menos,"),
        ("**Atención** · actor definitivo sin compromiso activo, o definitivo o expectante sin ninguna interacción",
         "cuando un actor definitivo no tiene ningún compromiso activo, o cuando un actor definitivo o expectante no tiene ni una interacción registrada."),
        ("**Seguimiento** · más de 90 días sin contacto, o valoración de hace más de 180 días",
         "Y uno de seguimiento cuando pasan más de noventa días sin contacto, o cuando la valoración tiene más de ciento ochenta días y conviene revisarla."),
        ("**Modelo de aprendizaje** · compromiso con 60 % o más de riesgo de incumplir (solo con datos suficientes)",
         "También puede avisar el modelo de aprendizaje automático, cuando estima sesenta por ciento o más de riesgo de que un compromiso no se cumpla a tiempo. Ese modelo solo se activa cuando hay suficientes compromisos cerrados para aprender."),
        ("= Orden: primero la gravedad; después la prioridad del actor = 50 % riesgo + 50 % relevancia de Mitchell",
         "El orden es primero por gravedad y, dentro de cada nivel, por la prioridad del actor: mitad su puntaje de riesgo y mitad su relevancia de Mitchell."),
    ])
    await t.pizarra("¿Cómo se calcula el semáforo de riesgo?", [
        ("= 35 % riesgo de conflicto + 25 % urgencia + 20 % compromisos vencidos + 20 % tiempo sin contacto",
         "El semáforo de riesgo es una suma ponderada: treinta y cinco por ciento el riesgo de conflicto, veinticinco la urgencia, veinte los compromisos vencidos y veinte el tiempo sin contacto."),
        ("Cada compromiso vencido vale 25 puntos (máximo 100) · 180 días sin contacto = 100 · ningún contacto = 100",
         "Cada compromiso vencido vale veinticinco puntos, hasta cien. Y el tiempo sin contacto llega a cien a los ciento ochenta días, o si nunca hubo contacto."),
        ("**Rojo** 60 o más · **Ámbar** de 35 a 59 · **Verde** menos de 35 · solo actores valorados",
         "Con sesenta o más el actor queda en rojo, de treinta y cinco a cincuenta y nueve en ámbar, y por debajo en verde. Los actores sin valorar no reciben puntaje."),
        ("Ejemplo · Veeduría: conflicto 75, urgencia 65, 1 compromiso vencido, 12 días sin contacto → ≈ 49 · **ámbar**",
         "Por ejemplo, la veeduría tiene riesgo de conflicto setenta y cinco, urgencia sesenta y cinco, un compromiso vencido y doce días sin contacto. Eso da unos cuarenta y nueve puntos: ámbar."),
    ])
    await t.pizarra("¿De dónde salen el índice de relacionamiento, las señales y la voz ciudadana?", [
        ("= Relacionamiento = 30 % poder + 20 % legitimidad + 25 % interés + 25 % participación − 20 % riesgo − 15 % × (100 − posición)",
         "El índice de relacionamiento sale solo de la valoración: suma poder, legitimidad, interés y participación histórica, y resta el riesgo de conflicto y qué tan lejos está la posición del actor de ser favorable. Siempre queda entre cero y cien."),
        ("**Señales inusuales** · riesgo 70 o más y 60 días sin contacto · 3 o más vencidos · salto brusco de clasificación",
         "Las señales inusuales aparecen cuando un actor con riesgo de setenta o más lleva sesenta días sin contacto, cuando acumula tres compromisos vencidos, o cuando su clasificación salta de golpe entre una valoración y la siguiente."),
        ("**Pulso de 30 días** y **resumen de la semana** · cuentan los registros por fecha",
         "El pulso de treinta días y el resumen de la semana cuentan los registros por fecha y los comparan con el periodo anterior."),
        ("**Voz ciudadana** · notas de 1 a 5 de ciudadanos (mínimo 3 por actor) frente al índice de relacionamiento",
         "La voz ciudadana compara las notas de uno a cinco que den los ciudadanos del piloto, con un mínimo de tres por actor, contra el índice de relacionamiento."),
        ("**AgentGD** · asistente con un modelo de lenguaje que consulta estos mismos datos para responder",
         "Y AgentGD es un asistente con un modelo de lenguaje que consulta estos mismos datos para responder. Conviene verificar lo que dice."),
    ])
    await t.di("En resumen: el usuario consulta el Dashboard, pero cada número sale de lo que el administrador registra y valora. Si un bloque se ve vacío, casi siempre es porque faltan actores por valorar o contactos por registrar.")


async def fondo_fundamentos(t):
    await a_fondo(t, "los Fundamentos", "Parte dos, a fondo: de dónde salen la escala, los pesos y los rangos que usa toda la plataforma.")
    await t.pizarra("¿De dónde salen la escala y los pesos del modelo?", [
        ("Fuente: el modelo del doctorado en que se basa GOVStake (Mitchell, Agle y Wood, 1997, y modelo SLX)",
         "Todo lo que la plataforma calcula sobre la relevancia de un actor viene del modelo del doctorado en que se basa GOVStake, que parte de la teoría de Mitchell, Agle y Wood, de mil novecientos noventa y siete."),
        ("Escala de 4 niveles: nula 0 · baja 1 · media 2 · alta 3 (par, para evitar respuestas «al medio»)",
         "Cada atributo se califica en cuatro niveles: nula, baja, media y alta, que valen de cero a tres. Es una escala par a propósito, para evitar que la gente responda siempre en el medio."),
        ("La base guarda de 0 a 100 y lo traduce: 0–24 nula · 25–49 baja · 50–74 media · 75–100 alta",
         "La base de datos guarda cada atributo de cero a cien, porque los mismos datos alimentan los índices del PAE. Para el modelo se traducen así: de cero a veinticuatro, nula; de veinticinco a cuarenta y nueve, baja; de cincuenta a setenta y cuatro, media; y de setenta y cinco a cien, alta."),
        ("= Relevancia = poder × 13/30 + legitimidad × 10/30 + urgencia × 7/30   (resultado de 0 a 3)",
         "La relevancia multiplica cada nivel por su peso: trece treintavos el poder, diez treintavos la legitimidad y siete treintavos la urgencia. De ahí salen el cuarenta y tres, el treinta y tres y el veintitrés por ciento."),
        ("Rangos: nula hasta 0,22 · baja hasta 1,00 · media-baja 1,03–1,47 · media-alta 1,53–1,97 · alta desde 2,00",
         "El resultado, de cero a tres, cae en uno de cinco rangos: nula, baja, media baja, media alta o alta, desde dos en adelante."),
        ("Ejemplo · código PLU 3-3-2 → 3 × 0,433 + 3 × 0,333 + 2 × 0,233 = **2,77 · alta**",
         "Por ejemplo, poder alto, legitimidad alta y urgencia media, el código tres tres dos, da dos coma setenta y siete: relevancia alta."),
        ("Ponderación por apareamiento: si el administrador la usa, sus pesos reemplazan los de referencia y quedan guardados con la valoración",
         "Y si el administrador usa la ponderación por apareamiento al valorar, sus propios pesos reemplazan a los de referencia para ese actor, y quedan guardados para poder reproducir el cálculo después."),
    ])
    await t.di("Esta es la misma calculadora que corre por dentro cuando el administrador valora a un actor real. Por eso conviene entenderla antes de valorar.")


async def fondo_actores(t):
    await a_fondo(t, "los Actores", "Parte dos, a fondo: de dónde sale cada actor, quién lo califica y a dónde va cada variable que se le pone.")
    await t.pizarra("¿De dónde sale un actor y quién lo califica?", [
        ("Origen 1 · el **administrador** lo registra con «Nuevo actor»",
         "Un actor puede llegar de dos formas. La primera: el administrador lo registra con Nuevo actor."),
        ("Origen 2 · **sincronización** con Interoperabilidad X-Road: sola cada 24 horas, o con «Sincronizar ahora»",
         "La segunda: la sincronización con la plataforma de Interoperabilidad X-Road, que copia las entidades públicas cada veinticuatro horas, o cuando el administrador pulsa Sincronizar ahora. Llegan con poder, legitimidad y urgencia en cero, es decir, sin valoración. Y la sincronización nunca borra una valoración que ya exista."),
        ("Califica **solo el administrador** · la valoración queda con su correo y la fecha",
         "Al actor lo califica solo el administrador, y la valoración queda guardada con quién la hizo y cuándo."),
        ("Cada vez que se guarda: una foto en el **historial** y una revisión de las **alertas** de ese actor",
         "Cada vez que se guarda, la plataforma toma una foto en el historial, la que viste con el ícono del reloj, y revisa las alertas de ese actor."),
    ])
    await t.pizarra("¿A dónde va cada variable de la valoración?", [
        ("Poder · legitimidad · urgencia → clasificación **Mitchell**, código PLU y relevancia",
         "Poder, legitimidad y urgencia van a la clasificación de Mitchell, al código PLU y a la relevancia."),
        ("Poder · legitimidad · influencia · interés → **índice de priorización** de la Matriz",
         "Poder, legitimidad, influencia e interés forman el índice de priorización de la matriz."),
        ("Frecuencia de intentos de influencia → **expresión de liderazgo** sugerida",
         "La frecuencia de intentos de influencia decide la expresión de liderazgo sugerida."),
        ("Riesgo de conflicto · posición · participación · interés → **índice de relacionamiento**, **alertas** y **protocolo**",
         "El riesgo de conflicto, la posición, la participación y el interés van al índice de relacionamiento, a las alertas y al protocolo."),
        ("Urgencia y riesgo de conflicto → **semáforo de riesgo** del Dashboard",
         "Y la urgencia y el riesgo de conflicto, además, al semáforo de riesgo del Dashboard."),
    ])
    await t.di("Por eso la Presidencia, que acabamos de valorar, ya tiene índice: es el promedio de su poder, su legitimidad, su influencia y su interés.",
               lambda: t.resaltar("tr:has-text('Presidencia de la República')"))


async def fondo_matriz(t):
    await a_fondo(t, "la Matriz y Mapa", "Parte dos, a fondo: cómo se calcula el índice de priorización y cómo se ubica cada burbuja en el mapa.")
    await t.pizarra("¿Cómo se calcula el índice de priorización?", [
        ("= Índice = (poder + legitimidad + influencia + interés) ÷ 4",
         "El índice de priorización es un promedio simple de cuatro variables: poder, legitimidad, influencia e interés. Cada una pesa veinticinco por ciento."),
        ("Los cuatro valores los pone el **administrador** al valorar al actor, de 0 a 100",
         "Esos cuatro valores los pone el administrador cuando valora al actor, de cero a cien. Nadie edita la matriz directamente."),
        ("**Alta** 75 o más · **Media** de 50 a 74 · **Baja** de 25 a 49 · **Monitoreo** menos de 25",
         "Con setenta y cinco o más la prioridad es alta; de cincuenta a setenta y cuatro, media; de veinticinco a cuarenta y nueve, baja; y por debajo, monitoreo."),
        ("Ejemplo · Alcaldía de Tunja: 85, 75, 80 y 90 → **82,5 · prioridad alta**",
         "Por ejemplo, la Alcaldía de Tunja tiene poder ochenta y cinco, legitimidad setenta y cinco, influencia ochenta e interés noventa: su índice es ochenta y dos coma cinco, prioridad alta."),
        ("Sin valoración todo está en cero → monitoreo, y la cobertura lo cuenta como «sin valorar»",
         "Un actor sin valoración tiene todo en cero: queda en monitoreo y la cobertura de evaluación lo cuenta como pendiente."),
    ])
    await t.pizarra("¿Cómo se ubica cada actor en el mapa?", [
        ("Ejes: las dos variables elegidas (por defecto poder × interés), de 0 a 100",
         "En el mapa, cada eje es una de las variables de la valoración, de cero a cien. Por defecto, poder en horizontal e interés en vertical."),
        ("Tamaño de la burbuja: la influencia del actor",
         "El tamaño de la burbuja es la influencia."),
        ("50 o más cuenta como alto · poder e interés altos: **gestionar de cerca**",
         "Cincuenta o más cuenta como alto. Si el poder y el interés son altos, el actor cae en gestionar de cerca."),
        ("Poder alto e interés bajo: **mantener satisfechos** · interés alto y poder bajo: **mantener informados** · ambos bajos: **monitorear**",
         "Si tiene poder pero poco interés, mantener satisfechos; si le importa pero tiene poco poder, mantener informados; y si ambos son bajos, monitorear."),
    ])


async def fondo_mitchell(t):
    await a_fondo(t, "la clasificación Mitchell", "Parte dos, a fondo: cómo decide la plataforma el tipo de cada actor y de dónde sale la expresión de liderazgo con su porcentaje de confianza.")
    await t.pizarra("¿Cómo decide la plataforma el tipo de cada actor?", [
        ("Cada atributo (0 a 100) se vuelve un nivel: nula, baja, media o alta",
         "Primero, poder, legitimidad y urgencia, que el administrador puso de cero a cien, se convierten en niveles: nula, baja, media o alta."),
        ("Un atributo está **presente** si su nivel es baja o más (25 o más)",
         "Un atributo cuenta como presente si su nivel es al menos bajo, es decir, veinticinco o más."),
        ("0 atributos → no relevante · 1 → **latente** · 2 → **expectante** · 3 → **definitivo**",
         "Si no tiene ninguno es no relevante; con uno es latente; con dos, expectante; y con los tres, definitivo."),
        ("Cuáles: solo poder = inactivo · solo legitimidad = discrecional · solo urgencia = demandante · P+L = dominante · P+U = peligroso · L+U = dependiente",
         "Y según cuáles tenga recibe un nombre: solo poder es inactivo; solo legitimidad, discrecional; solo urgencia, demandante; poder y legitimidad, dominante; poder y urgencia, peligroso; y legitimidad y urgencia, dependiente."),
        ("Código PLU = los tres niveles en orden: poder, legitimidad, urgencia",
         "El código PLU son esos tres niveles en orden: poder, legitimidad y urgencia."),
    ])
    await t.pizarra("¿De dónde sale la expresión de liderazgo y su confianza?", [
        ("Entran la **relevancia** (0 a 3) y la **frecuencia** de intentos de influencia (nivel 0 a 3)",
         "La expresión de liderazgo se decide con dos datos: la relevancia, de cero a tres, y la frecuencia de intentos de influencia."),
        ("Relevancia 1,985 o más → **delegación**; con frecuencia media o alta → **decisión conjunta**",
         "Con relevancia de uno coma noventa y ocho o más se sugiere delegación, o decisión conjunta si el actor presiona con frecuencia media o alta."),
        ("De 1,53 a 1,98 → **consulta**; con frecuencia media o alta → decisión conjunta",
         "Entre uno coma cincuenta y tres y uno coma noventa y ocho, consulta, o decisión conjunta si presiona con frecuencia."),
        ("De 1,03 a 1,52 → **consulta** · menos de 1,03 → **autocracia**; con frecuencia media o alta → consulta",
         "Entre uno coma cero tres y uno coma cincuenta y dos, consulta. Y por debajo, autocracia, salvo que presione con frecuencia, que entonces es consulta."),
        ("= Confianza = 58 + hasta 27 según la distancia a esos umbrales (+5 con frecuencia media o alta), entre 50 % y 90 %",
         "El porcentaje de confianza mide qué tan lejos está la relevancia de esos cortes: si cae justo en un umbral, la recomendación es frágil; si está lejos, es estable. Va de cincuenta a noventa por ciento."),
        ("Ejemplo · Alcaldía de Tunja: 3-3-2, relevancia 2,77, frecuencia baja → **delegación, 85 %**",
         "Por ejemplo, la Alcaldía de Tunja: código tres tres dos, relevancia dos coma setenta y siete y frecuencia baja. Se sugiere delegación, con ochenta y cinco por ciento de confianza."),
        ("Sin valoración no hay recomendación: sería inventar una percepción",
         "Y sin valoración no hay recomendación, porque sería inventar una percepción que nadie registró. Es una sugerencia: el líder decide."),
    ])


async def fondo_compromisos(t):
    await a_fondo(t, "los Compromisos", "Parte dos, a fondo: de dónde salen los estados, qué avisos generan los compromisos y cómo aprende el modelo que estima si se van a cumplir.")
    await t.pizarra("¿Cuándo queda vencido un compromiso y qué avisos genera?", [
        ("Los registra y actualiza **solo el administrador**: actor, qué se acordó, prioridad y fecha límite",
         "Los compromisos los registra y los actualiza solo el administrador: con qué actor, qué se acordó, la prioridad y la fecha límite."),
        ("**Vencido** = la fecha límite ya pasó y sigue pendiente o en progreso: lo calcula la plataforma",
         "Vencido no es un estado que alguien marque: la plataforma lo calcula sola cuando la fecha límite ya pasó y el compromiso sigue pendiente o en progreso."),
        ("Vencido → aviso **crítico** en «Qué atender hoy» de inmediato · vence en 7 días o menos → aviso de atención",
         "Un compromiso vencido aparece de inmediato como aviso crítico en Qué atender hoy. Y uno que vence en siete días o menos, como aviso de atención."),
        ("Vencido → **alerta crítica** al guardar la valoración del actor o al pulsar «Revisar ahora» en Alertas",
         "Además se convierte en alerta crítica cuando se guarda la valoración de ese actor, o cuando el administrador pulsa Revisar ahora en Alertas."),
        ("Cada vencido suma 25 puntos al **semáforo de riesgo** del actor",
         "Cada compromiso vencido suma veinticinco puntos al semáforo de riesgo del actor."),
        ("Un actor **definitivo** sin compromiso activo genera un aviso para crear uno",
         "Y si un actor definitivo no tiene ningún compromiso activo, el Dashboard sugiere crear uno."),
    ])
    await t.pizarra("¿Cómo estima el modelo si un compromiso se cumplirá a tiempo?", [
        ("Aprende de los cerrados: **a tiempo** = cumplido hasta un día después del plazo · **tarde** = cumplido después, o abierto y vencido",
         "El modelo aprende de los compromisos que ya se cerraron. Cuenta como a tiempo el cumplido hasta un día después del plazo, y como tarde el cumplido después o el que sigue abierto con el plazo vencido."),
        ("No usa los cancelados ni los que no tienen fecha límite",
         "Los cancelados y los que no tienen fecha límite no se usan."),
        ("9 rasgos tomados como estaban al crearlo: prioridad, plazo, poder, legitimidad, urgencia, conflicto, interacciones previas, días sin contacto e incumplimientos previos",
         "Se fija en nueve rasgos tomados como estaban cuando se creó el compromiso, para no usar información del futuro: la prioridad, el plazo, el poder, la legitimidad, la urgencia y el riesgo de conflicto del actor, sus interacciones previas, el tiempo sin contacto y sus incumplimientos anteriores."),
        ("= Regresión logística · validación cruzada de 5 pliegues · se activa con 30 ejemplos (8 por clase) y 5 puntos más que la línea base",
         "Es una regresión logística, probada con validación cruzada. Solo se activa con al menos treinta compromisos cerrados, ocho de cada tipo, y si acierta por lo menos cinco puntos más que adivinar siempre lo más común."),
        ("Avisa cuando estima 60 % o más de riesgo de incumplir y el plazo vence en 30 días o menos",
         "Cuando está activo, avisa en Qué atender hoy si estima sesenta por ciento o más de riesgo de incumplir un compromiso que vence en los próximos treinta días."),
    ])
    await t.di("Por eso es importante cambiar el estado de cada compromiso cuando se cumple: así el modelo tiene de dónde aprender.")


async def fondo_relacionamientos(t):
    await a_fondo(t, "Relacionamiento", "Parte dos, a fondo: a dónde va cada interacción que se registra y qué números cambia en la plataforma.")
    await t.pizarra("¿Qué cambia en la plataforma cuando registro una interacción?", [
        ("La registra el **administrador** justo después del contacto: actor, tipo, fecha, tema y resultado",
         "Cada interacción la registra el administrador, idealmente justo después del contacto."),
        ("La fecha más reciente de cada actor es su **último contacto**",
         "De todas las interacciones de un actor, la fecha más reciente es su último contacto. Ese es el dato clave."),
        ("Último contacto → **semáforo de riesgo**: 20 % del puntaje, llega al máximo a los 180 días",
         "Con él se calcula el tiempo sin contacto, que es el veinte por ciento del semáforo de riesgo y llega al máximo a los ciento ochenta días."),
        ("→ **Qué atender hoy**: definitivo o expectante sin ninguna interacción, o con más de 90 días sin contacto",
         "También alimenta Qué atender hoy: avisa si un actor definitivo o expectante no tiene ninguna interacción, o lleva más de noventa días sin contacto."),
        ("→ **Señales inusuales**: riesgo de conflicto de 70 o más y más de 60 días sin contacto",
         "Y las señales inusuales, cuando un actor con riesgo de conflicto alto lleva más de sesenta días sin contacto."),
        ("→ **Resumen de la semana**, **pulso de 30 días** y el **modelo de aprendizaje** de compromisos",
         "Además, el resumen de la semana y el pulso de treinta días cuentan las interacciones, y el modelo de compromisos usa las interacciones previas de cada actor."),
        ("El **índice de relacionamiento** NO se calcula con ellas: sale de la valoración del administrador",
         "Una aclaración: el índice de relacionamiento no se calcula con estas interacciones. Sale de la valoración del administrador, con la participación histórica, el interés y la posición del actor."),
    ])
    await t.di("Por ejemplo, la audiencia pública con la veeduría fue hace doce días: esa es la fecha que usa hoy su semáforo de riesgo.",
               lambda: t.resaltar(t.tarjeta("Audiencia pública sobre el contrato de acueducto")))


async def fondo_alertas(t):
    await a_fondo(t, "las Alertas", "Parte dos, a fondo: qué valor exacto dispara cada alerta, quién la genera y cuándo.")
    await t.pizarra("¿De dónde salen las alertas? ¿Qué valor dispara cada una?", [
        ("Riesgo de conflicto **70 o más** → crítica «Alto riesgo de conflicto» · de 50 a 69 → atención «moderado»",
         "Riesgo de conflicto de setenta o más dispara una alerta crítica; de cincuenta a sesenta y nueve, una de atención."),
        ("Posición **30 o menos** → atención «Posición contraria o desfavorable»",
         "Una posición de treinta o menos frente al proyecto, una de atención."),
        ("Urgencia **70 o más** → atención «Alta urgencia»",
         "Urgencia de setenta o más, otra de atención."),
        ("Participación histórica **20 o menos** → informativa «Baja participación»",
         "Participación histórica de veinte o menos, una informativa."),
        ("Poder **y** influencia de 70 o más → informativa «Actor de alto poder e influencia»",
         "Poder e influencia de setenta o más a la vez, una informativa que recomienda relación cercana."),
        ("Frecuencia de intentos de influencia **80 o más** → informativa",
         "Frecuencia de intentos de influencia de ochenta o más, otra informativa."),
        ("Compromiso abierto con el plazo vencido → crítica «Compromiso vencido»",
         "Y un compromiso abierto con el plazo vencido, una alerta crítica."),
    ])
    await t.pizarra("¿Cómo avisa la plataforma cuando un actor cambia?", [
        ("Al guardar una valoración se compara con la **anterior** del mismo actor",
         "Cada vez que el administrador guarda una valoración, la plataforma la compara con la valoración anterior del mismo actor."),
        ("Posición que **baja 20 puntos o más** → «Su posición empeoró» · crítica si queda en 30 o menos",
         "Si la posición baja veinte puntos o más, avisa que empeoró. Es crítica si el actor queda en zona contraria, treinta o menos."),
        ("Posición que **sube 20 puntos o más** → informativa «Su posición mejoró»",
         "Si sube veinte puntos o más, una informativa: es buen momento para consolidar acuerdos."),
        ("Riesgo de conflicto que **sube 20 puntos o más** → «Riesgo de conflicto en aumento»",
         "Si el riesgo de conflicto sube veinte puntos o más, avisa que va en aumento; es crítica si llega a setenta."),
        ("Cambio de clasificación de Mitchell → informativa «Cambió de definitivo a expectante»…",
         "Y si el actor cambia de clasificación de Mitchell, por ejemplo de definitivo a expectante, también avisa."),
        ("El título lleva los valores (de 55 a 32) y el historial del actor guarda posición y riesgo",
         "El título lleva los valores de antes y de ahora, y el historial del actor guarda la posición y el riesgo de cada valoración, para que el cambio quede trazable."),
    ])
    await t.pizarra("¿Quién genera las alertas y cuándo?", [
        ("Nadie las escribe ni las califica: las dispara la **valoración del administrador** con esas reglas",
         "Nadie escribe ni califica las alertas: las dispara la valoración que hizo el administrador, al pasar por esas reglas."),
        ("Se revisan al crear un actor, al guardar su valoración, o con «Revisar ahora» para todos",
         "Se revisan al crear un actor, al guardar su valoración, o para todos a la vez con Revisar ahora."),
        ("Los actores **sin valoración** no generan alertas de reglas: sus ceros darían falsas alarmas",
         "Los actores sin valoración no generan alertas de reglas, porque sus ceros darían falsas alarmas, como una posición contraria que nadie registró."),
        ("No se repiten: mientras haya una igual sin leer, no se crea otra",
         "No se repiten: mientras haya una igual sin leer para el mismo actor, no se crea otra."),
        ("Marcarla como leída solo la saca de pendientes: si la causa sigue, puede volver en la próxima revisión",
         "Marcarla como leída solo la saca de pendientes; no cambia la valoración. Si la causa sigue, puede volver a aparecer en la próxima revisión."),
    ])
    await t.clic(t.page.get_by_role("button", name=re.compile(r"^\s*Todas")).first, espera=1.2)
    await t.di("Por ejemplo, esta alerta crítica de la veeduría salió porque el administrador valoró su riesgo de conflicto en setenta y cinco.",
               lambda: t.resaltar(t.tarjeta("Alto riesgo de conflicto")), ver=["Alto riesgo de conflicto"])
    await t.di("Y la de alta urgencia de la Alcaldía de Tunja, porque su urgencia quedó en setenta.",
               lambda: t.resaltar(t.tarjeta("Alta urgencia")), ver=["Alta urgencia"])
    await t.di("Y esta salió por un cambio: los medios regionales pasaron de una posición de cincuenta y cinco a treinta y dos en su nueva valoración.",
               lambda: t.resaltar(t.tarjeta("Su posición empeoró")), ver=["Su posición empeoró: de 55 a 32"])


async def fondo_protocolo(t):
    await a_fondo(t, "el Protocolo", "Parte dos, a fondo: de dónde sale el protocolo base y qué valor de la valoración produce cada ajuste.")
    await t.pizarra("¿De dónde salen el protocolo y sus ajustes?", [
        ("**Protocolo base**: una ficha fija por tipo de actor (ciudadanía, veedurías, concejo, medios, universidades, entidades públicas…)",
         "El protocolo base es una ficha fija por tipo de actor, que viene en la base de conocimiento de la plataforma."),
        ("Trae objetivo, nivel de incidencia, canales, frecuencia, formato, requisitos e indicadores",
         "Trae el objetivo del relacionamiento, el nivel de incidencia, los canales, la frecuencia, el formato, los requisitos y los indicadores."),
        ("Riesgo de conflicto 70 o más → gestión **crítica** y frecuencia inmediata y semanal · de 40 a 69 → **media** · menos → normal",
         "Encima van los ajustes, según la valoración del administrador. Con riesgo de conflicto de setenta o más, la gestión pasa a crítica y la frecuencia a inmediata y semanal; de cuarenta a sesenta y nueve, a media."),
        ("Posición 30 o menos → priorizar el diálogo · 70 o más → actor aliado: co-ejecución",
         "Con una posición de treinta o menos, se recomienda priorizar el diálogo; con setenta o más, es un aliado y se sugiere co-ejecutar."),
        ("Prioridad alta en la Matriz (índice 75 o más) → asignar un responsable dedicado",
         "Si el actor tiene prioridad alta en la matriz, se sugiere asignarle un responsable dedicado."),
        ("«Cómo decidir con este actor» = la **expresión de liderazgo** de Mitchell",
         "Y el recuadro Cómo decidir con este actor es la expresión de liderazgo que calcula la clasificación Mitchell."),
        ("Sin valoración → solo el protocolo base, sin ajustes",
         "Si el actor no está valorado, solo se ve el protocolo base."),
    ])
    await t.arriba()
    await t.di("Por eso la veeduría sale con gestión crítica: su riesgo de conflicto es setenta y cinco. Y con prioridad media, porque su índice de priorización es sesenta y ocho coma setenta y cinco.",
               lambda: t.resaltar(t.tarjeta("Protocolo personalizado por actor")))


async def fondo_reportes(t):
    await a_fondo(t, "los Reportes", "Parte dos, a fondo: cómo se arma cada reporte y qué regla produce cada recomendación.")
    await t.pizarra("¿Cómo se arman los reportes y sus recomendaciones?", [
        ("Se calcula en el momento con los actores **valorados**; los que no tienen valoración solo se cuentan",
         "Los reportes se calculan en el momento, con los actores valorados. Los que no tienen valoración solo se cuentan como pendientes."),
        ("Resumen ejecutivo: conteos por prioridad, por tipo Mitchell y de riesgo de conflicto de 70 o más",
         "El resumen ejecutivo cuenta cuántos actores hay en cada prioridad, en cada tipo de Mitchell, y cuántos tienen riesgo de conflicto de setenta o más."),
        ("Prioridad alta → gestionar · riesgo 70 o más → desescalar · posición 30 o menos con poder 60 o más → construir confianza",
         "Cada recomendación sale de una regla. Prioridad alta, gestionar. Riesgo de conflicto de setenta o más, desescalar. Posición contraria con poder de sesenta o más, construir confianza."),
        ("Índice de relacionamiento menor de 40 → reactivar · influencia 70 o más con participación menor de 40 → incorporar",
         "Índice de relacionamiento por debajo de cuarenta, reactivar. Mucha influencia con poca participación, incorporar."),
        ("Definitivos → atender · peligrosos → contener · dependientes → articular · sin valorar → valorar",
         "Y según Mitchell: atender a los definitivos, contener a los peligrosos, articular a los dependientes y valorar a los que aún no tienen percepción."),
        ("Si ninguna regla se cumple: «Ecosistema saludable»",
         "Si no se cumple ninguna regla, el reporte dice ecosistema saludable."),
    ])


async def fondo_evaluar(t):
    await a_fondo(t, "Evaluar actores", "Parte dos, a fondo: de dónde sale el cuestionario, cómo se calcula tu estilo de liderazgo y a dónde van tus calificaciones.")
    await t.pizarra("¿De dónde sale el cuestionario y a dónde van mis calificaciones?", [
        ("Es la versión digital del instrumento en papel «Liderazgo y Grupos de Interés» del doctorado (Universidad Nacional de Colombia)",
         "El cuestionario es la versión digital del instrumento en papel Liderazgo y Grupos de Interés, del doctorado de la Universidad Nacional de Colombia, adaptado para que lo responda cualquier persona."),
        ("Liderazgo situacional: 12 situaciones de Hersey y Blanchard · cada respuesta suma a un estilo: dirigir, persuadir, participar o delegar",
         "El liderazgo situacional usa las doce situaciones de Hersey y Blanchard. Cada respuesta suma un punto a un estilo: dirigir, persuadir, participar o delegar. El más elegido es tu estilo principal."),
        ("Ramas del actor: cambian según su tipo (si no tiene propias, las de entidad pública) · taxonomía de Vieira, 2012",
         "Las ramas de cada actor dependen de su tipo, según la taxonomía de Vieira, de dos mil doce. Si un tipo no tiene ramas propias, se usan las de entidad pública."),
        ("Cada rama: poder, legitimidad, urgencia y frecuencia de 0 a 3, la misma escala del modelo Mitchell",
         "En cada rama calificas poder, legitimidad, urgencia y frecuencia de cero a tres, la misma escala del modelo Mitchell."),
        ("Se guarda tu encuesta con tus datos (solo los ve el administrador) y te llega la confirmación al correo",
         "Al guardar, tu encuesta queda con tus datos, que solo ve el administrador, y te llega la confirmación al correo."),
        ("Tus calificaciones **no cambian** la valoración del administrador, ni la matriz ni las alertas: van a «Resultados»",
         "Importante: tus calificaciones no cambian la valoración del administrador, ni la matriz, ni las alertas. Van a Resultados de la evaluación, donde se promedian con las de los demás."),
        ("Puedes editarla cuando pasen 24 horas desde que la guardaste",
         "Y puedes editarla cuando pasen veinticuatro horas desde que la guardaste."),
    ])


async def fondo_resultados(t):
    await a_fondo(t, "los Resultados", "Parte dos, a fondo: cómo se calculan los promedios, la clasificación y el liderazgo sugerido de cada actor.")
    await t.pizarra("¿Cómo se calculan los resultados de la evaluación?", [
        ("Por cada rama: promedio de poder, legitimidad, urgencia y frecuencia de todas las encuestas",
         "Por cada rama del actor, la plataforma promedia el poder, la legitimidad, la urgencia y la frecuencia que le dieron todas las personas."),
        ("General del actor: promedio de todas las ramas y todas las encuestas",
         "El resultado general del actor es el promedio de todas sus ramas en todas las encuestas."),
        ("= Nivel = promedio redondeado (0,5 sube) · relevancia = poder × 13/30 + legitimidad × 10/30 + urgencia × 7/30",
         "Cada promedio se redondea a un nivel de cero a tres, y la relevancia se calcula con los mismos pesos del modelo: trece, diez y siete treintavos."),
        ("Ejemplo · Presidencia: 2,64 · 2,73 · 1,73 → niveles 3-3-2 → relevancia **2,46 · alta**",
         "Por ejemplo, la Presidencia: poder dos coma sesenta y cuatro, legitimidad dos coma setenta y tres y urgencia uno coma setenta y tres. Eso da el código tres tres dos y una relevancia de dos coma cuarenta y seis: alta."),
        ("Con eso: código PLU, tipo de Mitchell, rango y liderazgo sugerido, con las mismas reglas de siempre",
         "Con eso salen el código PLU, el tipo de Mitchell, el rango y el liderazgo sugerido, con las mismas reglas que se usan para la valoración del administrador."),
        ("Datos demográficos solo con 3 encuestas o más · el usuario nunca ve nombres ni correos",
         "Los datos demográficos solo aparecen con tres encuestas o más, para que nadie pueda ser identificado."),
        ("Es una medición **aparte** de la valoración del administrador: sirve para compararlas",
         "Y recuerda: es una medición aparte de la valoración del administrador. Sirve para comparar la percepción de muchas personas con la del líder."),
    ])


async def fondo_validacion(t):
    await a_fondo(t, "la Validación", "Parte dos, a fondo: cómo se calculan los puntajes y qué se hace con ellos.")
    await t.pizarra("¿Cómo se calculan los puntajes de la validación?", [
        ("Cada criterio del PAE: promedio de sus 2 afirmaciones (1 a 5)",
         "Cada criterio del PAE es el promedio de sus dos afirmaciones, de uno a cinco."),
        ("= Criterio (0 a 100) = (promedio − 1) ÷ 4 × 100   · un 4 en todo da **75**",
         "Ese promedio se lleva a una escala de cero a cien: se le resta uno, se divide entre cuatro y se multiplica por cien. Un cuatro en todo da setenta y cinco."),
        ("= SUS = (Σ impares − 1) + (Σ 5 − pares) × 2,5   · ítems pares en negativo",
         "La usabilidad usa la fórmula estándar SUS: los ítems impares aportan su valor menos uno, los pares, cinco menos su valor, porque están en negativo, y la suma se multiplica por dos coma cinco."),
        ("Lectura SUS: **68** es el promedio de referencia · 72 buena · 85 excelente",
         "Sesenta y ocho es el promedio de referencia de la escala; desde setenta y dos es buena y desde ochenta y cinco, excelente."),
        ("Resultados = promedio de todas las personas que validaron",
         "Los resultados son el promedio de todas las personas que validaron la plataforma."),
    ])
    await t.pizarra("¿Quién ve las respuestas y para qué sirven?", [
        ("Una validación por cuenta, editable · no se guarda el nombre",
         "Cada cuenta tiene una sola validación y puede editarla; no se guarda el nombre de nadie."),
        ("Desglose por perfil solo con **3 respuestas o más**, para que nadie sea reconocible",
         "El desglose por perfil aparece solo con tres respuestas o más, para que nadie sea reconocible."),
        ("Comentarios libres: solo el administrador",
         "Los comentarios libres solo los lee el administrador."),
        ("Sirve para el objetivo 4 del PAE: validar el prototipo con quienes lo usan",
         "Todo esto responde al objetivo cuatro del PAE: validar el prototipo evaluando utilidad, claridad, trazabilidad y valor para decidir, con las personas que lo usan."),
    ])


GUIONES = {
    "dashboard": (dashboard, None),
    "fundamentos": (fundamentos, "viewer"),
    "actores": (actores, "admin"),
    "matriz": (matriz, "viewer"),
    "mitchell": (mitchell, "viewer"),
    "compromisos": (compromisos, "admin"),
    "relacionamientos": (relacionamientos, "admin"),
    "alertas": (alertas, "admin"),
    "protocolo": (protocolo, "viewer"),
    "reportes": (reportes, "viewer"),
    "evaluar": (evaluar, "viewer"),
    "resultados": (resultados, "viewer"),
    "validacion": (validacion, "viewer"),
}


async def main(slugs):
    resumen = []
    for slug in slugs:
        fn, rol = GUIONES[slug]
        inf = await grabar(f"govstake-{slug}", WEB, sesion(rol) if rol else None, fn, f"{SALIDA}/govstake-{slug}.mp4")
        faltan = [p for p in inf["pasos"] if p["faltan"]]
        print(slug, inf["duracion"], "s", "ERROR " + inf["error"] if inf["error"] else "", "faltan:", [(p["t"], p["faltan"]) for p in faltan])
        resumen.append(inf)


if __name__ == "__main__":
    asyncio.run(main(sys.argv[3:] or list(GUIONES)))
