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
    await t.di("Más abajo, la ruta de integración lista las entidades pendientes con su fecha estimada de conexión y la justificación técnica de en qué van.",
               lambda: t.resaltar(t.tarjeta("Ruta de Integración")), ver=["Ruta de Integración"])
    await t.arriba()
    await t.di("Y el botón «Exportar reporte plataforma» descarga el informe completo en PDF.",
               lambda: t.resaltar("button:has-text('Exportar reporte plataforma')"))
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
    await t.di("Al registrarla, la plataforma le estima la madurez y le asigna servicios, y desde ya la incluyen los reportes. El usuario no ve este botón: su acceso es de consulta.",
               lambda: t.clic("form button[type=submit]", espera=2.5), ver=["Madurez estimada"])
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
    await t.cierre(PLAT, "Siguiente: la Evaluación de madurez", "Así se usa el mapa. En el siguiente video verás la evaluación de madurez.")


async def evaluacion(t):
    await t.ir("/evaluacion")
    await t.portada("Explicación paso a paso de la Evaluación de madurez", "Qué tan preparada está cada entidad para interoperar", PLAT,
                    "Explicación paso a paso de la Evaluación de madurez: muestra qué tan preparada está cada entidad para interoperar, según el Marco de Interoperabilidad del MinTIC.")
    await mostrar_guia(t, "la Evaluación de madurez")
    await t.di("Primero eliges la entidad en «Entidad en análisis». Elegimos el Ministerio de TIC.",
               lambda: t.elegir_texto("main select >> nth=0", "Ministerio de TIC"), lambda: t.esperar(2.5), ver=["Score global"])
    await t.di("Arriba ves su puntaje global, de cero a cien, y el nivel alcanzado: inicial, básico, intermedio o avanzado.",
               lambda: t.resaltar(t.tarjeta("Score global")))
    await t.di("El espectro de dominios muestra los cuatro dominios del marco: legal, organizacional, semántico y técnico. El dominio más bajo es por donde la entidad debe empezar a mejorar.",
               lambda: t.resaltar(t.tarjeta("Espectro de Dominios")), ver=["Espectro de Dominios"])
    await t.di("La matriz técnica detalla cada criterio evaluado, con su valor, su porcentaje y su interpretación.",
               lambda: t.resaltar(t.tarjeta("Matriz Técnica de Evaluación")), ver=["Matriz Técnica"])
    await t.di("Y el registro histórico reúne las evaluaciones de todas las entidades, con la fecha y quién las hizo, para comparar.",
               lambda: t.resaltar(t.tarjeta("Registro Histórico")), ver=["Registro Histórico"])
    await t.di("Si una entidad no tiene evaluación registrada, en vez del puntaje aparece «Protocolo de evaluación pendiente».")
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
    await t.di("Recuerda: son estimaciones a partir de los datos registrados, y requieren revisión humana antes de tomar decisiones.")
    await t.cierre(PLAT, "Fin de los tutoriales de Interoperabilidad", "Con esto terminas el recorrido por la plataforma de Interoperabilidad X-Road. Cada sección tiene su guía y su video.")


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
