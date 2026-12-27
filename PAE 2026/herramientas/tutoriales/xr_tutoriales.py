"""Guiones de los video tutoriales de la plataforma de Interoperabilidad X-Road."""
import asyncio, sys
from grabador import grabar
from xr_comun import WEB, env, sesion

PLAT = "Interoperabilidad X-Road"
SALIDA = sys.argv[1]
GUIA = "section.xr-guia"
ENTENDIDO = "button:has-text('Entendido, plegar guía')"


async def mostrar_guia(t, nombre):
    await t.di(f"Al entrar a {nombre}, arriba aparece la guía «¿Cómo funciona?»: qué hace la sección, con qué datos se arma, qué se necesita antes y qué puede hacer cada rol. Desde ahí también se abre este video.",
               lambda: t.resaltar(GUIA), ver=["¿Cómo funciona"])
    await t.di("Cuando ya la leíste, pulsa «Entendido» y queda plegada; puedes volver a abrirla cuando quieras.",
               lambda: t.clic(ENTENDIDO), ver=["ver la guía"])


async def dashboard(t):
    await t.ir("/login")
    await t.portada("Explicación paso a paso del ingreso y el Dashboard", "Cómo entrar y leer el centro de mando", PLAT,
                    "Explicación paso a paso de cómo ingresar a la plataforma de Interoperabilidad X-Road y cómo leer su Dashboard.")
    await t.di("Primero eliges el tipo de acceso. El usuario tiene acceso de solo lectura: consulta y descarga reportes. El administrador tiene acceso completo: por ejemplo, registra entidades y reentrena el modelo de inteligencia artificial.",
               lambda: t.resaltar(".role-btn >> nth=0", 2.5), lambda: t.resaltar(".role-btn.admin"), ver=["Acceso de solo lectura"])
    await t.di("Entramos como usuario: escribimos el correo y la contraseña, y pulsamos ingresar.",
               lambda: t.clic(".role-btn >> nth=0"), lambda: t.escribir("form input >> nth=0", env("ANALYST_EMAIL")),
               lambda: t.escribir("input[type=password]", env("ANALYST_PASSWORD")))
    await t.di("Listo, estamos dentro.", lambda: t.clic("button[type=submit]", espera=3))
    await t.esperar(3)
    await t.di("A la izquierda está el menú con las siete secciones. Cada una tiene su guía y su video tutorial.",
               lambda: t.resaltar("nav >> nth=-1"), ver=["Análisis IA"])
    await mostrar_guia(t, "el Dashboard")
    await t.di("Los indicadores de arriba resumen el ecosistema: el total de entidades, cuántas ya están conectadas a X-Road, cuántas están pendientes en su plan de vinculación, la tasa de conexión, los servicios activos y la madurez promedio.",
               lambda: t.resaltar(t.tarjeta("Total de entidades")), ver=["Conectadas X-Road"])
    await t.di("Con este selector ves solo un sector, por ejemplo Salud. Todos los indicadores se recalculan.",
               lambda: t.elegir_texto("main select >> nth=0", "Salud"), lambda: t.esperar(2),
               lambda: t.page.locator("main select").first.select_option(index=0))
    await t.di("El flujo por sector compara cuántas entidades conectadas y pendientes tiene cada sector, y la ecualización de estados muestra el balance total.",
               lambda: t.resaltar(t.tarjeta("Flujo por sector")), ver=["Flujo por sector"])
    await t.di("La red de interconexión X-Road muestra qué entidades intercambian datos entre sí: en el centro el núcleo, alrededor los sectores y luego las entidades. Puedes verla como red, sobre el mapa, en 3D o con un recorrido guiado.",
               lambda: t.resaltar(t.tarjeta("Red de interconexión")), ver=["Red de interconexión"])
    await t.di("Haz clic en una entidad, un sector o el núcleo para ver sus conexiones.",
               lambda: t.clic("button:has-text('Ver en mapa')", espera=2.5), lambda: t.clic("button:has-text('Ver en red')", espera=1))
    await t.di("Más abajo, la ruta de integración lista las entidades registradas que aún no están conectadas, con la nota de avance que registre el administrador.",
               lambda: t.resaltar(t.tarjeta("Ruta de Integración")), ver=["Ruta de Integración"])
    await t.arriba()
    await t.di("Y el botón «Exportar reporte plataforma» descarga el informe completo en PDF, que ahora incluye las evidencias oficiales de cada entidad.",
               lambda: t.resaltar("button:has-text('Exportar reporte plataforma')"))
    await fondo_dashboard(t)
    await t.cierre(PLAT, "Siguiente: Entidades", "Así se lee el Dashboard. En el siguiente video verás el directorio de entidades.")


async def entidades(t):
    await t.ir("/entidades")
    await t.esperar(1.5)
    await t.portada("Explicación paso a paso de Entidades", "El directorio de entidades públicas", PLAT,
                    "Explicación paso a paso de la sección Entidades: el directorio de las entidades públicas del ecosistema de interoperabilidad.")
    await mostrar_guia(t, "Entidades")
    await t.di("Cada tarjeta es una entidad: su nombre y sigla, su NIT, su departamento, su sector, su nivel de madurez y cuántos servicios ofrece.",
               lambda: t.resaltar(t.tarjeta("Presidencia de la República")), ver=["Presidencia de la República"])
    await t.di("Puedes buscar por nombre, sigla o NIT. Buscamos el SENA.",
               lambda: t.escribir("input[placeholder^='Buscar por nombre']", "SENA"), lambda: t.esperar(1.5))
    await t.di("Con el ícono de servicios ves qué servicios de intercambio de datos ofrece la entidad.",
               lambda: t.clic("button[title='Ver servicios de la entidad']", espera=2),
               lambda: t.resaltar(t.page.get_by_text("Servicios de la entidad", exact=True).filter(visible=True).first.locator("xpath=..")),
               ver=["Servicios de la entidad"])
    await t.clic("button[title='Ver servicios de la entidad']", espera=0.5)
    await t.page.locator("input[placeholder^='Buscar por nombre']").fill("")
    await t.esperar(1)
    await t.di("También puedes filtrar por sector institucional y por estado de conexión: conectada, en proceso de vinculación o sin conexión.",
               lambda: t.clic("button:has-text('Filtros')", espera=1), lambda: t.resaltar("main select >> nth=0", 2), lambda: t.resaltar("main select >> nth=1"))
    await t.di("Abajo cambias de página: hay ciento veinticuatro entidades. Son las mismas que GOVStake tres sesenta sincroniza como actores cada veinticuatro horas.",
               lambda: t.bajar(1600, 20), ver=["Showing"])
    await t.arriba()
    await t.di("Como administrador aparece el botón «Registrar nodo», para agregar una entidad nueva.",
               lambda: t.clic("button:has-text('Registrar nodo')", espera=1), ver=["Registrar entidad"])
    await t.di("Se escribe el nombre, el NIT, la sigla, el sector, el departamento y su estado en X-Road.",
               lambda: t.escribir("#entidad-nombre", "Alcaldía de Duitama"), lambda: t.escribir("#entidad-nit", "891855138"),
               lambda: t.escribir("#entidad-sigla", "ALCDUITAMA"), lambda: t.page.locator("#entidad-sector").select_option(index=1),
               lambda: t.escribir("#entidad-departamento", "Boyacá"))
    await t.di("Al registrarla, la plataforma le estima la madurez con los datos que tiene y desde ya la incluyen los reportes. Si quedara conectada, además le asignaría los servicios del catálogo base. El usuario no ve este botón: su acceso es de consulta.",
               lambda: t.clic("form button[type=submit]", espera=2.5), ver=["Madurez estimada"])
    await fondo_entidades(t)
    await t.cierre(PLAT, "Siguiente: la Matriz de servicios", "Así funciona el directorio de entidades. En el siguiente video verás la matriz de servicios.")


async def matriz(t):
    await t.ir("/matriz")
    await t.portada("Explicación paso a paso de la Matriz de servicios", "El catálogo de servicios de intercambio de datos", PLAT,
                    "Explicación paso a paso de la Matriz de servicios: el catálogo de los servicios con los que las entidades intercambian datos.")
    await mostrar_guia(t, "la Matriz de servicios")
    await t.di("Los contadores separan los servicios por protocolo: REST y SOAP son servicios web tradicionales, y X-Road es la capa segura de intercambio del Estado.",
               lambda: t.resaltar(t.tarjeta("X-Road Endpoints")), ver=["Total Ecosystem"])
    await t.di("En la tabla cada fila es un servicio: su nombre, la entidad que lo ofrece, su categoría, su protocolo y su estado operativo.",
               lambda: t.resaltar("table"))
    await t.di("Filtramos por protocolo X-Road…",
               lambda: t.clic("main select >> nth=0", espera=0.2), lambda: t.page.locator("main select").first.select_option(index=3),
               lambda: t.esperar(1.5))
    await t.di("…y por categoría, por ejemplo consulta. Así ves solo los servicios de consulta por X-Road.",
               lambda: t.page.locator("main select").nth(1).select_option(index=1), lambda: t.esperar(1.5))
    await t.di("Con «Restablecer filtros» vuelves a ver todo el catálogo.",
               lambda: t.clic("button:has-text('Restablecer filtros')", espera=1.5))
    await fondo_matriz(t)
    await t.cierre(PLAT, "Siguiente: el Mapa interactivo", "Así se consulta la matriz de servicios. En el siguiente video verás el mapa interactivo.")


async def mapa(t):
    await t.ir("/mapa")
    await t.esperar(2)
    await t.portada("Explicación paso a paso del Mapa interactivo", "Dónde están las entidades y cómo van", PLAT,
                    "Explicación paso a paso del Mapa interactivo: ubica en el mapa de Colombia cada entidad, con un color según su estado de conexión a X-Road.")
    await mostrar_guia(t, "el Mapa")
    await t.di("El panel de control cuenta el ecosistema total, las entidades operativas, es decir conectadas, las que están en proceso y las desconectadas.",
               lambda: t.resaltar(t.tarjeta("Ecosistema total")), ver=["Operativos"])
    await t.di("Cada marcador es una entidad. El color indica su estado: operativa, pendiente de validación o desconectada. Con más y menos acercas o alejas el mapa.",
               lambda: t.resaltar(".leaflet-container"))
    await t.di("En «Rastrear entidad» buscas una por nombre. Escribimos Medellín.",
               lambda: t.escribir("input[placeholder^='RASTREAR'], input[placeholder^='Rastrear']", "Medellín"), lambda: t.esperar(2))
    await t.di("La lista de nodos en radar muestra las que cumplen la búsqueda; al hacer clic en una, el mapa va hasta ella y abre su ficha.",
               lambda: t.clic(t.page.get_by_text("Alcaldía Medellín", exact=False).last, espera=2.5))
    await t.di("También puedes filtrar por sector y por estado de conexión. Así, por ejemplo, ves en qué regiones faltan entidades por conectar.",
               lambda: t.resaltar("main select >> nth=0", 2), lambda: t.resaltar("main select >> nth=1"))
    await fondo_mapa(t)
    await t.cierre(PLAT, "Siguiente: la Evaluación de madurez", "Así se usa el mapa. En el siguiente video verás la evaluación de madurez.")


async def evaluacion(t):
    await t.ir("/evaluacion")
    await t.portada("Explicación paso a paso de la Evaluación de madurez", "Qué tan preparada está cada entidad para interoperar", PLAT,
                    "Explicación paso a paso de la Evaluación de madurez: muestra qué tan preparada está cada entidad para interoperar, según el Marco de Interoperabilidad del MinTIC.")
    await mostrar_guia(t, "la Evaluación de madurez")
    await t.di("Primero eliges la entidad en «Entidad en análisis». Elegimos el Ministerio de TIC.",
               lambda: t.elegir_texto("main select >> nth=0", "Ministerio de TIC"), lambda: t.esperar(2.5), ver=["Score global"])
    await t.di("Arriba ves su puntaje global, de cero a cien, y el nivel alcanzado. Ojo: es el puntaje registrado en la plataforma, no una calificación oficial. Para eso están las evidencias oficiales, más abajo.",
               lambda: t.resaltar(t.tarjeta("Score global")))
    await t.di("El espectro de dominios muestra los cuatro dominios del marco: legal, organizacional, semántico y técnico. El dominio más bajo es por donde la entidad debe empezar a mejorar.",
               lambda: t.resaltar(t.tarjeta("Espectro de Dominios")), ver=["Espectro de Dominios"])
    await t.di("Las evidencias oficiales muestran lo que dicen fuentes públicas sobre la entidad: su puntaje en el FURAG de la Función Pública, su índice de transparencia de la Procuraduría y los datasets que publica en datos punto gov punto co.",
               lambda: t.resaltar(t.tarjeta("Evidencias oficiales")), ver=["Evidencias oficiales", "FURAG"])
    await t.di("Cada dato trae el enlace «Ver registro oficial», que abre el registro original en la fuente para que cualquiera lo compruebe. La plataforma las vuelve a consultar sola cada día.",
               lambda: t.resaltar("text=Ver registro oficial >> nth=0"))
    await t.di("La matriz técnica detalla cada criterio evaluado, con su valor, su porcentaje, su interpretación y su respaldo oficial: «Con evidencia oficial», con la fuente y el dato que lo respalda, o «Sin evidencia oficial», con la razón.",
               lambda: t.resaltar(t.tarjeta("Matriz Técnica de Evaluación")), ver=["Matriz Técnica", "Respaldo oficial"])
    await t.di("Y el registro histórico reúne las evaluaciones de todas las entidades, con la fecha y quién las hizo, para comparar.",
               lambda: t.resaltar(t.tarjeta("Registro Histórico")), ver=["Registro Histórico"])
    await t.di("Si una entidad no tiene evaluación registrada, en vez del puntaje aparece «Protocolo de evaluación pendiente».")
    await fondo_evaluacion(t)
    await t.cierre(PLAT, "Siguiente: Reportes", "Así se lee la evaluación de madurez. En el siguiente video verás los reportes.")


async def reportes(t):
    await t.ir("/reportes")
    await t.portada("Explicación paso a paso de Reportes", "Los datos del ecosistema listos para Excel", PLAT,
                    "Explicación paso a paso de la sección Reportes: descarga los datos del ecosistema en archivos de Excel y resume las brechas más comunes.")
    await mostrar_guia(t, "Reportes")
    await t.di("Hay tres reportes: el registro de entidades, con el inventario completo; la matriz de interoperabilidad, con los servicios y protocolos; y las métricas de madurez según el MinTIC. Cada uno dice cuántos registros tiene.",
               lambda: t.resaltar(t.tarjeta("Registro de nodo entidades")), ver=["Métricas de madurez"])
    await t.di("Pulsa «Descargar» y se baja un archivo de Excel generado en ese momento con los datos actuales.",
               lambda: t.clic("button[aria-label^='Descargar'] >> nth=0", espera=2))
    await t.di("Abajo, el análisis de brechas lista las acciones que más entidades tienen pendientes, y a cuántas afecta cada una. Sirve para decidir qué acompañamiento dar primero.",
               lambda: t.resaltar(t.tarjeta("Análisis predictivo de brechas")), ver=["Impacto"])
    await t.di("Tanto el usuario como el administrador pueden descargar los reportes.")
    await fondo_reportes(t)
    await t.cierre(PLAT, "Siguiente: Análisis IA", "Así se usan los reportes. En el siguiente video verás el análisis con inteligencia artificial.")


async def analisis(t):
    await t.ir("/analisis-ia")
    await t.esperar(4)
    await t.portada("Explicación paso a paso del Análisis con IA", "Qué entidades están más cerca de conectarse", PLAT,
                    "Explicación paso a paso del Análisis con inteligencia artificial: un modelo aprende de las entidades ya conectadas para estimar cuáles están más cerca de conectarse y qué debe hacer cada una.")
    await mostrar_guia(t, "Análisis IA")
    await t.di("Arriba está la situación de hoy: el porcentaje de entidades conectadas, la proyección a doce meses, la madurez promedio y qué tan completos están los datos.",
               lambda: t.resaltar(t.tarjeta("Proyección a 12 meses")), ver=["Proyección a 12 meses"])
    await t.di("El vector de crecimiento dibuja tres escenarios: conservador, probable y optimista, con cuántas entidades más se conectarían en cada uno.",
               lambda: t.resaltar(t.tarjeta("Vector de crecimiento")), ver=["Conservador"])
    await t.di("«Cómo se entrenó el modelo» dice qué tan bien predice: el porcentaje de aciertos en entidades que no vio al entrenar, comparado con no usar modelo. También el algoritmo y en qué datos se fija.",
               lambda: t.resaltar(t.tarjeta("Cómo se entrenó el modelo")), ver=["de aciertos"])
    await t.di("«Lo que encontró el análisis» lo resume en palabras: dónde está la red, qué distingue a las conectadas, cuál es el primer bloqueo y qué sectores van más lentos.",
               lambda: t.resaltar(t.tarjeta("Lo que encontró el análisis")), ver=["Lo que encontró el análisis"])
    await t.di("«Las más cerca de conectarse» ordena las entidades sin conectar según cuánto se parecen a las que ya lo están. Tocamos la primera para ver su análisis.",
               lambda: t.resaltar(t.tarjeta("Las más cerca de conectarse")),
               lambda: t.clic(t.page.locator("#candidatas li, #candidatas button").first, espera=3), ver=["Por qué este porcentaje"])
    await t.di("«Por qué este porcentaje» explica qué datos suben o bajan el parecido de esta entidad. Y «Qué hacer, en orden de impacto» lista las acciones recomendadas.",
               lambda: t.resaltar(t.tarjeta("Qué hacer, en orden de impacto")))
    await t.di("Puedes marcar las acciones que la entidad piensa cumplir y la plataforma simula cómo cambiaría su madurez.",
               lambda: t.clic(t.tarjeta("Qué hacer, en orden de impacto").locator("input[type=checkbox]").first, espera=1.5))
    await t.di("Como administrador, además registras el seguimiento de cada acción: pendiente, en curso o cumplida. Y arriba están «Reentrenar modelo» y la opción de unificar la escala de madurez.",
               lambda: t.resaltar("select[aria-label^='Seguimiento de la acción']"))
    await fondo_analisis(t)
    await t.cierre(PLAT, "Fin de los tutoriales de Interoperabilidad", "Con esto terminas el recorrido por la plataforma de Interoperabilidad X-Road. Cada sección tiene su guía y su video.")


# ------------------------------------------------- parte 2: a fondo (de dónde sale cada dato)
async def a_fondo(t, nombre, voz):
    await t.seccion("Parte 2 · A fondo", f"De dónde sale cada dato de {nombre}", PLAT, voz)


async def fondo_dashboard(t):
    await a_fondo(t, "el Dashboard", "Parte dos, a fondo: de dónde sale cada indicador del Dashboard, quién lo cambia y cómo se calcula.")
    await t.pizarra("¿De dónde sale cada indicador del Dashboard?", [
        ("Fuente: el **catálogo de entidades** y sus servicios, que registra y actualiza el **administrador**",
         "Todos los indicadores salen del catálogo de entidades y de sus servicios, que registra y actualiza el administrador. El usuario solo los consulta."),
        ("Total = entidades activas · Conectadas = estado X-Road «conectada» · Pendientes = «en proceso»",
         "El total cuenta las entidades activas. Conectadas son las que tienen estado X-Road conectada, y pendientes las que están en proceso de vinculación. Ese estado lo define el administrador en la ficha de cada entidad."),
        ("= Tasa de conexión = conectadas ÷ total × 100   (77 ÷ 124 = 62,1 %)",
         "La tasa de conexión es conectadas sobre el total, por cien. Aquí, setenta y siete de ciento veinticuatro: sesenta y dos coma uno por ciento."),
        ("Servicios activos = servicios en estado «activo» · Madurez promedio = promedio de la **última** evaluación de cada entidad",
         "Servicios activos cuenta los servicios en estado activo. La madurez promedio toma la última evaluación de cada entidad, así una entidad reevaluada no cuenta dos veces, y respeta el filtro por sector."),
        ("El selector de sector repite las mismas cuentas solo con las entidades de ese sector",
         "Al elegir un sector, se repiten exactamente las mismas cuentas, pero solo con las entidades de ese sector."),
    ])
    await t.pizarra("¿De dónde salen la red, la ruta de integración y el reporte?", [
        ("Red: núcleo → sectores → entidades, según el catálogo · las líneas entre entidades son las relaciones de intercambio registradas",
         "La red dibuja el núcleo, los sectores y las entidades según el catálogo. Las líneas entre entidades son las relaciones de intercambio de datos registradas en la base."),
        ("Ruta de integración: las entidades con estado **pendiente** en la base, tal como están registradas",
         "La ruta de integración lista las entidades que en la base tienen estado pendiente, tal como están registradas. Son datos de demostración, sin verificar con una fuente oficial."),
        ("**No** se estiman fechas de conexión: no hay una fuente oficial que las respalde · la nota la escribe el administrador",
         "La plataforma no estima fechas de conexión, porque no hay una fuente oficial que las respalde. La columna de notas muestra lo que el administrador registre sobre el avance real de cada entidad."),
        ("El reporte PDF se arma en el navegador **al pulsar el botón**, con las cifras y las evidencias oficiales de ese momento",
         "Y el reporte en PDF se arma en el navegador en el momento en que lo descargas, con las cifras de ese instante y con una sección de evidencias oficiales: FURAG, índice de transparencia y datos abiertos de cada entidad. Por eso siempre trae lo más reciente."),
    ])


async def fondo_entidades(t):
    await a_fondo(t, "las Entidades", "Parte dos, a fondo: de dónde sale cada entidad, quién cambia su estado y qué se recalcula solo.")
    await t.pizarra("¿De dónde sale cada entidad y quién la actualiza?", [
        ("Catálogo inicial cargado en la base + las que registra el **administrador** con «Registrar nodo»",
         "Las entidades vienen de un catálogo inicial cargado en la base, más las que registra el administrador con Registrar nodo."),
        ("Ficha: NIT, sigla, sector, departamento, coordenadas, contacto y responsable de TI",
         "Cada ficha tiene el NIT, la sigla, el sector, el departamento, las coordenadas, los datos de contacto y el responsable de tecnología."),
        ("Estado X-Road: sin conexión, en proceso o conectada · lo define el administrador",
         "Su estado en X-Road, sin conexión, en proceso o conectada, lo define el administrador."),
        ("Servicios: protocolo, categoría, estado, estándares, documentación, pruebas y URL de acceso",
         "Y sus servicios registran el protocolo, la categoría, el estado, los estándares, la documentación, las pruebas y la dirección de acceso."),
    ])
    await t.pizarra("¿Qué se recalcula solo cuando cambia una entidad?", [
        ("Al crear o editar una entidad o un servicio, se **recalcula sola** su estimación de madurez",
         "Cada vez que se crea o se edita una entidad o uno de sus servicios, la plataforma recalcula sola su estimación de madurez."),
        ("Las evaluaciones hechas por una persona o cargadas como datos iniciales **no se sobreescriben**",
         "Las evaluaciones hechas por una persona, o cargadas como datos iniciales, nunca se sobreescriben solas."),
        ("Cambian al instante: indicadores del Dashboard, mapa, matriz, reportes y análisis con IA",
         "Con el cambio se actualizan al instante los indicadores del Dashboard, el mapa, la matriz, los reportes y el análisis con inteligencia artificial."),
        ("GOVStake 360 copia estas entidades como actores cada 24 horas, sin valoración",
         "Y GOVStake tres sesenta copia estas entidades como actores cada veinticuatro horas. Allá llegan sin valoración, hasta que su administrador las califique."),
    ])


async def fondo_matriz(t):
    await a_fondo(t, "la Matriz de servicios", "Parte dos, a fondo: de dónde sale cada servicio de la matriz y para qué más sirve ese dato.")
    await t.pizarra("¿De dónde sale cada servicio de la matriz?", [
        ("Cada fila es un **servicio** registrado en la ficha de una entidad",
         "Cada fila de la matriz es un servicio registrado en la ficha de una entidad. La matriz no se edita aparte."),
        ("Protocolo: REST, SOAP o X-Road · categoría · estado: activo, en desarrollo o inactivo",
         "De cada servicio se registran su protocolo, su categoría y su estado: activo, en desarrollo o inactivo."),
        ("Los contadores cuentan los servicios por protocolo; los filtros recortan la misma lista",
         "Los contadores de arriba cuentan los servicios por protocolo, y los filtros solo recortan esa misma lista."),
        ("Los servicios alimentan la **madurez**: protocolo estándar, documentación, pruebas y URL suben los dominios técnico y semántico",
         "Además, los servicios alimentan la madurez de su entidad: tener protocolo estándar, documentación, pruebas registradas y dirección de acceso sube los dominios técnico y semántico."),
        ("Los registra el **administrador**; el usuario solo consulta",
         "Los registra el administrador; el usuario solo consulta."),
    ])


async def fondo_mapa(t):
    await a_fondo(t, "el Mapa", "Parte dos, a fondo: de dónde salen la ubicación y el color de cada marcador.")
    await t.pizarra("¿De dónde salen la ubicación y el color de cada marcador?", [
        ("Ubicación: la **latitud y longitud** registradas en la ficha de la entidad",
         "Cada marcador se ubica con la latitud y la longitud registradas en la ficha de la entidad."),
        ("Color = estado X-Road: **verde** conectada · **amarillo** en proceso · **rojo** sin conexión",
         "El color es su estado en X-Road: verde si está conectada, amarillo si está en proceso, y rojo si no tiene conexión."),
        ("Los contadores cuentan las entidades por estado, con los filtros aplicados",
         "Los contadores del panel cuentan las entidades de cada estado, con los filtros que tengas puestos."),
        ("Una entidad sin coordenadas no puede aparecer en el mapa",
         "Si una entidad no tiene coordenadas registradas, no puede aparecer en el mapa."),
        ("Al cambiar el estado o la ubicación en Entidades, el mapa se actualiza solo",
         "Y cuando el administrador cambia su estado o su ubicación en Entidades, el mapa se actualiza solo."),
    ])


async def fondo_evaluacion(t):
    await a_fondo(t, "la Evaluación de madurez", "Parte dos, a fondo: cómo se calcula el puntaje de madurez, con qué pesos, quién evalúa y de dónde salen las evidencias oficiales.")
    await t.pizarra("¿Cómo se calcula el puntaje de madurez?", [
        ("Basado en el Modelo de Madurez del Marco de Interoperabilidad del MinTIC: 4 dominios y sus lineamientos",
         "La estimación sigue el Modelo de Madurez del Marco de Interoperabilidad del MinTIC: cuatro dominios, con sus lineamientos."),
        ("Técnico: vinculación a X-Road 30 % · protocolo estándar 20 % · URL de acceso 20 % · pruebas 15 % · código de miembro 15 %",
         "El dominio técnico pesa la vinculación a X-Road treinta por ciento, el protocolo estándar veinte, la dirección de acceso veinte, las pruebas quince y el código de miembro quince."),
        ("Semántico: documentación 40 % · lenguaje común 35 % · estándar de datos 25 %",
         "El semántico: documentación cuarenta, lenguaje común treinta y cinco y estándar de datos veinticinco."),
        ("Organizacional: responsable de TI 40 % · servicios activos 40 % (25 puntos cada uno) · canales de contacto 20 %",
         "El organizacional: responsable de tecnología cuarenta, servicios activos cuarenta, a veinticinco puntos cada uno, y canales de contacto veinte."),
        ("Político-legal: vinculación formal a X-Road 55 % · estándar de seguridad 45 %",
         "Y el político legal: vinculación formal a X-Road cincuenta y cinco y estándar de seguridad cuarenta y cinco."),
        ("= Puntaje global = promedio simple de los 4 dominios (el MinTIC no publica pesos entre dominios)",
         "El puntaje global es el promedio simple de los cuatro dominios, porque el MinTIC no publica cuánto pesa cada uno."),
        ("**Avanzado** 75 o más · **Intermedio** 50 a 74 · **Básico** 25 a 49 · **Inicial** menos de 25",
         "Con setenta y cinco o más el nivel es avanzado; de cincuenta a setenta y cuatro, intermedio; de veinticinco a cuarenta y nueve, básico; y por debajo, inicial."),
    ])
    await t.pizarra("¿Quién evalúa la madurez de una entidad?", [
        ("«Estimación automática»: la calcula la plataforma cada vez que cambia la entidad o sus servicios",
         "Las evaluaciones que dicen Estimación automática las calcula la plataforma cada vez que cambia la entidad o sus servicios, con la evidencia registrada."),
        ("Otras (hechas por una persona o datos iniciales, como «Auditor Real-Time») no se tocan solas",
         "Las demás, hechas por una persona o cargadas como datos iniciales, como las de Auditor Real-Time, no se cambian solas."),
        ("Un criterio por debajo de 50 genera una **recomendación** de mejora",
         "Cada criterio que queda por debajo de cincuenta genera una recomendación de mejora."),
        ("No reemplaza el autodiagnóstico oficial del MinTIC: no puede ver la cultura ni la normatividad interna",
         "Es una estimación: no reemplaza el autodiagnóstico oficial del MinTIC, porque desde los datos no se pueden ver la cultura ni la normatividad interna de la entidad."),
    ])
    await t.pizarra("¿De dónde salen las evidencias oficiales?", [
        ("**FURAG** (Función Pública): puntaje de Gobierno Digital y subíndices · datos.gov.co, dataset daed-z4fw",
         "El FURAG lo mide la Función Pública: es el puntaje oficial de cada entidad en la Política de Gobierno Digital, con subíndices como servicios ciudadanos digitales, arquitectura y seguridad. Se lee del portal de datos abiertos."),
        ("**ITA** (Procuraduría): mide la sección de transparencia del portal web de la entidad · dataset im79-n45d",
         "El ITA lo mide la Procuraduría: revisa la sección de transparencia del sitio web de cada entidad, como pide la Ley 1712."),
        ("**datos.gov.co**: los conjuntos de datos que la entidad publica y qué tan recientes son",
         "Y del portal de datos abiertos salen los conjuntos de datos que publica cada entidad y qué tan recientes son."),
        ("Se consultan **solas cada día**; el administrador puede pulsar «Actualizar ahora»",
         "La plataforma consulta estas fuentes sola cada día, así que lo que se publique aparece sin cargarlo a mano. El administrador también puede pulsar Actualizar ahora."),
        ("Cada criterio se respalda con la fuente que lo mide · la documentación de APIs no tiene fuente pública",
         "Cada criterio se respalda con la fuente que lo mide; por ejemplo, la seguridad con el subíndice de seguridad del FURAG y la seguridad del portal en el ITA. La documentación de las APIs no la mide ninguna fuente pública, así que nunca aparece como respaldada."),
        ("No son el autodiagnóstico de MinTIC ni el registro X-Road de la AND: esos se piden por derecho de petición",
         "Estas fuentes no son el autodiagnóstico de madurez de MinTIC ni el registro de X-Road de la Agencia Nacional Digital. Esos datos no son públicos y se piden por derecho de petición."),
    ])


async def fondo_reportes(t):
    await a_fondo(t, "los Reportes", "Parte dos, a fondo: cómo se generan los archivos de Excel y de dónde sale el análisis de brechas.")
    await t.pizarra("¿Cómo se generan los reportes y el análisis de brechas?", [
        ("Los tres Excel se generan **en el momento**, con los datos actuales de la base",
         "Los tres archivos de Excel se generan en el momento en que los pides, con los datos actuales de la base. No son archivos guardados de antes."),
        ("Entidades: inventario y estado X-Road · Servicios: protocolos y categorías · Madurez: la evaluación más reciente de cada entidad",
         "El de entidades trae el inventario y su estado en X-Road; el de servicios, los protocolos y categorías; y el de madurez, la evaluación más reciente de cada entidad."),
        ("En los Excel el puntaje se clasifica: A 85 o más · B 70 a 84 · C 50 a 69 · D menos de 50",
         "En los Excel, cada puntaje se clasifica: A con ochenta y cinco o más, B de setenta a ochenta y cuatro, C de cincuenta a sesenta y nueve, y D por debajo."),
        ("Prioridad de acompañamiento: alta si baja de 50 · media si baja de 70 · baja en los demás",
         "Y la prioridad de acompañamiento es alta si el puntaje está por debajo de cincuenta, media si está por debajo de setenta, y baja en los demás casos."),
        ("Brechas: toma la última evaluación de madurez de cada entidad y agrupa las carencias que más se repiten",
         "El análisis de brechas toma la última evaluación de madurez de cada entidad y agrupa las carencias que más se repiten, con cuántas entidades afecta cada una."),
    ])


async def fondo_analisis(t):
    await a_fondo(t, "el Análisis IA", "Parte dos, a fondo: cómo aprende el modelo, de dónde sale cada porcentaje y cómo se arma la proyección.")
    await t.pizarra("¿Cómo aprende el modelo y de dónde sale cada porcentaje?", [
        ("Ejemplos: las entidades **conectadas** frente a las que **aún no** lo están",
         "El modelo aprende comparando las entidades ya conectadas con las que aún no lo están."),
        ("Rasgos: servicios activos, en desarrollo e inactivos, protocolos, categorías, canales de contacto, responsable de TI y otros datos de la ficha",
         "Se fija en los datos de cada ficha: cuántos servicios activos, en desarrollo e inactivos tiene, sus protocolos y categorías, sus canales de contacto, si tiene responsable de tecnología, y otros."),
        ("Compara regresión logística y bosque aleatorio con validación cruzada: siempre se prueba con entidades que no vio",
         "Prueba dos algoritmos, regresión logística y bosque aleatorio, con validación cruzada: siempre se evalúa con entidades que no vio al entrenar."),
        ("La probabilidad de cada entidad es la que obtuvo cuando quedó **fuera** del entrenamiento",
         "Y el porcentaje de cada entidad es el que obtuvo cuando quedó por fuera del entrenamiento, para que el modelo no se sepa la respuesta."),
        ("Cercanía: **alta** 60 % o más · **media** 35 % a 59 % · **baja** menos de 35 %",
         "Con sesenta por ciento o más, la cercanía es alta; de treinta y cinco a cincuenta y nueve, media; y por debajo, baja."),
    ])
    await t.pizarra("¿Cómo se arman la proyección y las acciones recomendadas?", [
        ("Conservador = las de cercanía alta · probable = suma de las probabilidades · optimista = alta + media",
         "En la proyección a doce meses, el escenario conservador cuenta las entidades de cercanía alta; el probable suma todas las probabilidades; y el optimista cuenta las de cercanía alta y media."),
        ("Ritmo: repartido en 4 trimestres hasta tener 3 meses de historial; después, el ritmo medido",
         "Mientras no haya tres meses de historial, esas conexiones se reparten por igual en cuatro trimestres. Después se usa el ritmo realmente medido."),
        ("Acciones: la ganancia de cada una es **exacta** según la fórmula de madurez",
         "Cuánto sube la madurez con cada acción recomendada no es una adivinanza: se calcula exacto con la misma fórmula de la evaluación de madurez."),
        ("«Reentrenar modelo» lo entrena de nuevo con los datos actuales · el seguimiento lo marca el administrador",
         "El administrador puede reentrenar el modelo con los datos actuales y marcar el seguimiento de cada acción."),
        ("Son estimaciones: requieren revisión humana antes de decidir",
         "Todo esto son estimaciones a partir de los datos registrados, y requieren revisión humana antes de tomar decisiones."),
    ])


GUIONES = {
    "dashboard": (dashboard, None),
    "entidades": (entidades, "admin"),
    "matriz": (matriz, "viewer"),
    "mapa": (mapa, "viewer"),
    "evaluacion": (evaluacion, "viewer"),
    "reportes": (reportes, "viewer"),
    "analisis-ia": (analisis, "admin"),
}


async def main(slugs):
    for slug in slugs:
        fn, rol = GUIONES[slug]
        inf = await grabar(f"interop-{slug}", WEB, sesion(rol) if rol else None, fn, f"{SALIDA}/interop-{slug}.mp4")
        faltan = [(p["t"], p["faltan"]) for p in inf["pasos"] if p["faltan"]]
        print(slug, inf["duracion"], "s", "ERROR " + inf["error"] if inf["error"] else "", "faltan:", faltan, flush=True)


if __name__ == "__main__":
    asyncio.run(main(sys.argv[2:] or list(GUIONES)))
