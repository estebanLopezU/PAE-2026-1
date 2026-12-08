# Informe oficial de la plataforma y del proyecto

**Proyecto:** PAE-2026-1 — Suite de Gobierno Digital: Interoperabilidad X-Road, GOVStake 360 y Portal de Entrada
**Autor:** Esteban Lopez Usma · Administración de Sistemas Informáticos
**Fecha de corte:** 8 de diciembre de 2026
**Estado:** en operación de demostración; pendiente de paso a operación oficial (ver sección 12)

Este documento describe qué es la plataforma, qué hace cada módulo, en qué estado está y qué falta para usarla oficialmente. Las cifras de la sección 7 se consultaron en la API pública de producción en la fecha de corte.

---

## 1. Resumen ejecutivo

El proyecto entrega una suite web con tres aplicaciones y un asistente de IA:

| Componente | Para qué sirve | Dirección |
|---|---|---|
| **Portal de Entrada** | Presenta la suite y da acceso a las dos plataformas | https://pae-portal.vercel.app |
| **Interoperabilidad X-Road** | Muestra qué entidades públicas intercambian información por X-Road, estima su madurez según el Marco de MinTIC y recomienda cómo avanzar | https://pae-interop.vercel.app |
| **GOVStake 360** | Registra y prioriza los grupos de interés de una entidad, y hace seguimiento a compromisos, alertas y protocolos de participación | https://pae-govstake.vercel.app |
| **AgentGD** | Asistente de IA dentro de ambas plataformas, que consulta los datos en vivo | Burbuja flotante |

Situación a la fecha de corte:

- La suite está publicada en Internet y funciona sin depender de un computador local.
- La plataforma de interoperabilidad registra **124 entidades**, de las cuales **77 (62,1 %) están conectadas a X-Road** y 47 están en proceso de vinculación.
- GOVStake 360 registra **134 actores**: las 124 entidades públicas sincronizadas desde la otra plataforma y 10 actores del caso piloto.
- El código tiene pruebas automáticas que se ejecutan en cada cambio y un monitoreo periódico de producción.
- La plataforma **no está lista todavía para uso oficial**: los datos de las entidades están incompletos, el historial apenas empieza y faltan validaciones con usuarios reales. La sección 12 detalla lo que falta.

---

## 2. Origen y objetivos

El proyecto nace de una Práctica Académica Especial (PAE) con dos líneas de trabajo:

1. **Interoperabilidad:** diagnosticar qué entidades públicas colombianas han implementado interoperabilidad (X-Road u otros mecanismos) y evaluar su madurez según el Marco de Interoperabilidad de MinTIC.
2. **Grupos de interés (GOVStake 360):** construir un prototipo para identificar, mapear y gestionar los actores estratégicos de una entidad, con priorización y seguimiento del relacionamiento. Se basa en el modelo de la tesis doctoral *Liderazgo y grupos de interés* (Pantoja Ospina, Universidad Nacional, 2015).

La trazabilidad entre cada requisito del PAE y el código está en `MATRIZ_TRAZABILIDAD_INTEROPERABILIDAD.md` y `MATRIZ_TRAZABILIDAD_GOVSTAKE.md`.

---

## 3. Arquitectura y tecnología

| Capa | Tecnología | Dónde corre |
|---|---|---|
| Interfaces web (3) | React 18, Vite, Tailwind CSS | Vercel |
| Servicios (2) | Python, FastAPI, SQLAlchemy, en contenedores Docker | Render |
| Bases de datos (2) | PostgreSQL | Neon |
| Asistente de IA | Modelos de lenguaje a través de OpenRouter | Servicio externo |
| Predicción | scikit-learn (regresión logística y bosque aleatorio) | Dentro del servicio de interoperabilidad |

Cada plataforma tiene su propio servicio y su propia base de datos. GOVStake 360 puede sincronizar las entidades públicas desde la plataforma de interoperabilidad.

- **Publicación:** cada cambio en la rama `main` se publica solo en Vercel y Render.
- **En local:** todo el entorno se levanta con un comando (`start-all.ps1`). Ver `MANUAL_LEVANTAR_PROYECTO.md`.
- **API pública de solo lectura:** `/api/v1/public/*` en ambos servicios, sin datos personales. La carpeta `ClienteAPI` trae un cliente de ejemplo.
- **Limitación del plan gratuito:** los servicios se suspenden tras 15 minutos sin uso; el primer acceso posterior puede tardar cerca de un minuto.

Detalle en `DEPLOY.md` y `GUIA_EJECUCION.md`.

---

## 4. Plataforma de Interoperabilidad X-Road

| Módulo | Qué hace |
|---|---|
| **Dashboard** | Indicadores de la red y la **Red de interconexión X-Road** en tres vistas: en red (árbol con el Estado como núcleo), en mapa (Colombia con sus departamentos y las conexiones) y en 3D. Incluye recorrido automático, panel con las conexiones de lo seleccionado y el botón **Exportar reporte plataforma** |
| **Entidades** | Directorio de entidades. El administrador registra entidades con sus servicios mediante un formulario |
| **Matriz** | Servicios de intercambio por entidad y protocolo |
| **Mapa** | Entidades sobre el mapa, con filtros |
| **Evaluación** | Madurez por entidad en los cuatro dominios del Marco (técnico, semántico, organizacional y político-legal) |
| **Reportes** | Descarga de listados en CSV y Excel |
| **Análisis IA** | Predicción de conexión, recomendaciones y plan de acción por entidad (sección 6) |
| **Auditoría de seguridad** | Registro de accesos |

### Madurez estimada automáticamente

Al crear o modificar una entidad o un servicio, la plataforma calcula una estimación de madurez a partir de los datos registrados, organizada según los lineamientos `LI.IOP.*` del Marco. Usa cuatro niveles: Inicial, Básico, Intermedio y Avanzado, sobre un puntaje de 0 a 100. No reemplaza el autodiagnóstico oficial de MinTIC. La fórmula está en `METODOLOGIA_MADUREZ.md`.

### Informe PDF de la plataforma

El botón **Exportar reporte plataforma** genera un PDF con portada, contenido, nueve secciones (resumen, conexión, madurez, servicios, directorio, entidades por conectar, análisis con IA, metodología y política de seguridad), encabezado y pie con numeración. Se arma con los datos del momento, así que cada descarga refleja el estado actual.

---

## 5. GOVStake 360

| Módulo | Qué hace |
|---|---|
| **Fundamentos** | Explica el modelo teórico y sus límites |
| **Actores** | Registro y caracterización de actores, con sus variables de análisis |
| **Matriz** | Mapa de poder, legitimidad e influencia, y matriz de priorización |
| **Mitchell** | Clasificación de actores (definitivo, expectante, latente, no relevante) |
| **Compromisos** | Historial de compromisos con cada actor |
| **Relacionamientos** | Registro de interacciones |
| **Alertas** | Avisos por cambios de posición, tensiones y riesgo de conflicto |
| **Protocolo** | Guía de participación según el tipo de actor |
| **Reportes** | Informes para la toma de decisiones |
| **Dashboard** | Tablero con el índice de calidad del relacionamiento |

El modelo y la clasificación se explican en `GOVSTAKE_MITCHELL.md`.

---

## 6. Análisis con IA

La página **Análisis IA** de la plataforma de interoperabilidad trabaja solo con datos registrados; no usa cifras fijas ni aleatorias.

| Función | Cómo funciona |
|---|---|
| **Predictor de conexión** | Un modelo aprende qué distingue a las entidades conectadas de las que no. Se prueba con validación cruzada, es decir, sobre entidades que no vio al entrenar, y la página compara sus aciertos con los de no usar modelo |
| **Vector de crecimiento** | Proyección a 12 meses con tres escenarios. Con tres meses o más de historial usa el ritmo medido; antes, un ritmo supuesto que la página declara |
| **Recomendaciones** | Por entidad, en orden de impacto: qué falta, cuántos puntos de madurez aporta y qué lineamiento la respalda |
| **Simulador** | Se marcan acciones y se ve cómo cambian el puntaje y el nivel |
| **Explicación** | Qué datos suben o bajan el resultado de cada entidad |
| **Calidad de datos** | Qué datos faltan por registrar, por entidad y en toda la red |
| **Seguimiento** | El administrador marca cada recomendación como pendiente, en curso o cumplida |
| **Plan de acción en PDF** | Documento por entidad, para entregárselo |
| **Registro del modelo** | Cada entrenamiento queda anotado, con alerta si los aciertos bajan |
| **Voz de la entidad** | Un párrafo en primera persona con la situación de la entidad. Opcionalmente lo redacta un modelo de lenguaje; sus cifras se comprueban contra los datos y, si alguna no coincide, el texto se descarta |

En la copia local de los datos, el modelo acertó cerca de 8 de cada 10 entidades, frente a 6 de cada 10 sin modelo. En producción la cifra puede variar y se consulta en la propia página.

**Cómo leerlo:** el porcentaje de cada entidad indica cuánto se parecen sus datos a los de las entidades conectadas. No es una fecha ni una garantía de conexión.

---

## 7. Estado de los datos

Cifras de la API pública de producción, 8 de diciembre de 2026.

**Interoperabilidad X-Road**

| Indicador | Valor |
|---|---|
| Entidades registradas | 124 |
| Conectadas a X-Road | 77 (62,1 %) |
| En proceso de vinculación | 47 |
| Servicios registrados | 170 |
| Madurez promedio (última evaluación) | 65,4 / 100 |
| Entidades por nivel | Inicial 23 · Básico 24 · Intermedio 0 · Avanzado 77 |

**GOVStake 360**

| Indicador | Valor |
|---|---|
| Actores registrados | 134 (124 entidades públicas sincronizadas y 10 del caso piloto) |
| Clasificación Mitchell | 10 definitivos · 124 sin clasificar como relevantes |
| Prioridad | 4 alta · 6 media · 124 en monitoreo |

**Sobre estas cifras**

- Provienen de una carga inicial de datos; no son un registro verificado entidad por entidad.
- En la revisión hecha sobre la copia local, ninguna entidad tenía registrados el responsable de TI ni los canales de contacto, y ningún servicio tenía estándares, documentación ni fecha de prueba.
- Las 77 entidades conectadas figuran todas en nivel Avanzado y no hay ninguna en Intermedio: la madurez registrada sigue al estado de conexión y no a una evaluación individual. La estimación automática da valores más bajos. La página de Análisis IA permite al administrador unificar ambas escalas.
- Las 124 entidades sincronizadas en GOVStake 360 aparecen como no relevantes y en monitoreo, lo que indica que aún no tienen sus variables de análisis asignadas.
- El informe académico de mayo de 2026 (`INFORME_PRACTICA_ACADEMICA.md`) cita 127 entidades y una madurez de 2,3 sobre 5. Corresponden a otro corte y a otra escala, y no coinciden con lo que hoy registra la plataforma.

---

## 8. Seguridad y protección de datos

- **Acceso:** inicio de sesión con token (JWT), contraseñas con bcrypt y bloqueo tras cinco intentos fallidos.
- **Roles:** solo el administrador crea o modifica. El usuario solo consulta y descarga reportes. La validación se hace en el servidor.
- **Auditoría:** se registran los accesos (usuario, acción, dirección IP y fecha).
- **Protecciones:** límite de 120 peticiones por minuto, cabeceras de seguridad HTTP y cifrado en tránsito.
- **Secretos:** las credenciales no están en el repositorio; se configuran en los paneles de Render y Vercel.
- **IA y datos personales:** al asistente y al modelo de lenguaje no se envían nombres de personas, correos ni teléfonos. La pantalla avisa cuando un dato sale hacia un servicio externo (OpenRouter).

Detalle y pendientes en `SECURITY_HARDENING.md`.

---

## 9. Calidad

| Qué | Cantidad |
|---|---|
| Pruebas del servicio de interoperabilidad | 71 |
| Pruebas de la interfaz de interoperabilidad | 54 |
| Pruebas del servicio de GOVStake 360 | 68 |
| Pruebas de la interfaz de GOVStake 360 | 6 |

Las pruebas corren en GitHub Actions en cada cambio (`pruebas.yml`) y un segundo flujo revisa que producción responda (`monitoreo.yml`). El Portal de Entrada no tiene pruebas automáticas.

Las interfaces se revisaron en escritorio y en una pantalla simulada de celular de 360 px. No se han probado en teléfonos reales ni con usuarios finales.

---

## 10. Cumplimiento del PAE

| Línea | Requisitos | Implementados | Parciales |
|---|---|---|---|
| Interoperabilidad | 25 | 22 | 3 |
| GOVStake 360 | 31 | 28 | 3 |

Los parciales no son funciones faltantes sino actividades externas: el derecho de petición y las entrevistas a responsables de TI, la validación con un caso institucional real y la gestión del consentimiento de los titulares. El detalle está en las dos matrices de trazabilidad.

---

## 11. Limitaciones

1. **Datos incompletos.** Mientras falten los datos descritos en la sección 7, el predictor decide sobre todo por el sector de la entidad y las recomendaciones se repiten entre entidades.
2. **Historial de un mes.** La proyección de crecimiento usa un ritmo supuesto hasta que haya tres meses guardados. La foto mensual se guarda cuando alguien abre Análisis IA; un mes sin visitas queda sin foto.
3. **Predicción sin comprobar en la realidad.** Los aciertos se miden sobre los datos de hoy; todavía no se ha comparado lo predicho con lo ocurrido.
4. **Conectores simulados.** Las consultas a X-Road, Datos Abiertos y Carpeta Ciudadana usan datos simulados; no hay integración con las fuentes oficiales.
5. **Madurez estimada.** Es una orientación calculada con datos registrados; no observa la cultura organizacional ni la normatividad interna.
6. **Plan gratuito.** Suspensión por inactividad y un cupo diario limitado del modelo de lenguaje.
7. **Artículo sin actualizar.** El artículo en LaTeX es de septiembre de 2026 y no describe las funciones añadidas después.

---

## 12. Qué falta para la operación oficial

| Prioridad | Tarea | Tipo |
|---|---|---|
| Alta | Cargar y verificar los datos reales de cada entidad: responsable de TI, canales, estándares, documentación y pruebas de sus servicios | Datos |
| Alta | Unificar la escala de madurez con la estimación automática, una vez cargados los datos | Decisión del administrador |
| Alta | Rotar la clave de firma de sesiones y las credenciales, y definir quiénes serán administradores | Seguridad |
| Alta | Pasar los servicios y la base de datos a un plan sin suspensión por inactividad | Infraestructura |
| Media | Acumular al menos tres meses de historial y programar la foto mensual para que no dependa de una visita | Datos y desarrollo |
| Media | Comparar automáticamente las predicciones con lo que ocurra | Desarrollo |
| Media | Validar con usuarios de una entidad real y probar en teléfonos | Validación |
| Media | Conectar con las fuentes oficiales, si la Agencia Nacional Digital lo autoriza | Trámite externo |
| Baja | Autenticación de dos factores para administradores y revocación de sesiones | Seguridad |
| Baja | Actualizar el artículo con las funciones nuevas | Documentación |

---

## 13. Documentos relacionados

| Tema | Documento |
|---|---|
| Índice de toda la documentación | `00-INDICE.md` |
| Publicación en Internet | `DEPLOY.md` |
| Levantar el proyecto en local | `MANUAL_LEVANTAR_PROYECTO.md`, `GUIA_EJECUCION.md` |
| Uso de la plataforma | `MANUAL-USUARIO.md` |
| Cálculo de la madurez | `METODOLOGIA_MADUREZ.md` |
| Modelo de GOVStake 360 | `GOVSTAKE_MITCHELL.md` |
| Seguridad | `SECURITY_HARDENING.md` |
| Trazabilidad con el PAE | `MATRIZ_TRAZABILIDAD_INTEROPERABILIDAD.md`, `MATRIZ_TRAZABILIDAD_GOVSTAKE.md` |
| Informe académico | `INFORME_PRACTICA_ACADEMICA.md` |
| Artículo | `articulo_xroad_12p.tex` y `articulo_xroad_12p.pdf` |
