"""Guiones de los video tutoriales de GOVStake 360."""
import asyncio, json, sys, urllib.request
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
    await t.di("Estas interacciones alimentan el índice de relacionamiento y el tiempo sin contacto que usa el semáforo de riesgo del Dashboard. Por eso conviene registrarlas justo después de cada contacto.")
    await t.cierre(PLAT, cierre_txt("Alertas"), "Así se lleva la bitácora de relacionamiento. En el siguiente video verás las alertas.")


async def alertas(t):
    await t.ir("/alertas")
    await t.portada("Explicación paso a paso de Alertas", "Qué actores requieren atención", PLAT,
                    "Explicación paso a paso de la sección Alertas: avisos automáticos de qué actores requieren atención, para no tener que revisarlos uno por uno.")
    await mostrar_guia(t, "Alertas")
    await t.di("Cada alerta tiene un nivel: crítica, atención o informativa; el motivo, el actor y la fecha. Conviene atender primero las críticas.",
               lambda: t.resaltar(t.tarjeta("Alto riesgo de conflicto")), ver=["Crítica"])
    await t.di("Salen de reglas sobre la valoración: riesgo de conflicto alto o moderado, posición desfavorable, baja participación, alta urgencia o mucha frecuencia de intentos de influencia. También de los compromisos vencidos.",
               lambda: t.resaltar(t.tarjeta("Compromiso vencido")))
    await t.di("Se generan solas al guardar una valoración. El botón «Revisar ahora» evalúa de nuevo a todos los actores valorados, por ejemplo después de valorar varios.",
               lambda: t.clic("button:has-text('Revisar ahora')", espera=2))
    await t.di("Cuando revisas una alerta, la marcas como leída, una por una o todas a la vez con «Marcar todas». La pestaña «Pendientes» muestra solo las que faltan.",
               lambda: t.clic(t.page.get_by_role("button", name="Leída").first, espera=1.2), lambda: t.resaltar("button:has-text('Marcar todas')"))
    await t.di("El usuario ve las alertas; revisar y marcarlas como leídas lo hace el administrador.")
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
    await t.cierre(PLAT, "Fin de los tutoriales de GOVStake 360", "Con esto terminas el recorrido por GOVStake tres sesenta. Recuerda que cada sección tiene su guía y su video.")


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
