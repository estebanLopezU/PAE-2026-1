# Informe oficial de la plataforma y del proyecto

**Proyecto:** PAE-2026-1 — Suite de Gobierno Digital: Interoperabilidad X-Road, GOVStake 360 y Portal de Entrada
**Autor:** Esteban Lopez Usma · Administración de Sistemas Informáticos
**Fecha de corte:** 8 de diciembre de 2026 (cifras de la sección 8) · **última actualización:** 27 de diciembre de 2026
**Estado:** en preparación. El lanzamiento oficial está previsto, pero todavía no tiene fecha.

Este documento describe qué es la plataforma, qué hace cada módulo, en qué estado está hoy y qué debe cumplirse antes de lanzarla. Las cifras de la sección 8 se consultaron en la API pública de producción en la fecha de corte.

---

## 1. Resumen ejecutivo

El proyecto entrega una suite web con tres aplicaciones y un asistente de IA:

| Componente | Para qué sirve | Dirección |
|---|---|---|
| **Portal de Entrada** | Presenta la suite y da acceso a las dos plataformas | https://pae-portal.vercel.app |
| **Interoperabilidad X-Road** | Muestra qué entidades públicas intercambian información por X-Road, estima su madurez según el Marco de MinTIC y recomienda cómo avanzar | https://pae-interop.vercel.app |
| **GOVStake 360** | Registra y prioriza los grupos de interés de una entidad, y hace seguimiento a compromisos, alertas y protocolos de participación | https://pae-govstake.vercel.app |
| **AgentGD** | Asistente de IA dentro de ambas plataformas, que consulta los datos en vivo | Burbuja flotante |

Lo esencial a la fecha de corte:

- **La suite está construida y publicada.** Funciona en Internet sin depender de un computador local, con pruebas automáticas en cada cambio.
- **La red tiene 124 entidades:** 77 conectadas a X-Road (62,1 %) y 47 en proceso de vinculación.
- **GOVStake 360 tiene 134 actores:** 10 del caso de demostración, ya valorados, y las 124 entidades públicas, cargadas pero **sin valorar a propósito**. Su valoración se hará en una prueba piloto con ciudadanos, prevista para una etapa posterior.
- **Aún no se lanza.** El software está listo para demostración; lo que falta es sobre todo trabajo de datos, validación y operación, no de programación. La sección 3 resume la preparación y la sección 13 el camino al lanzamiento.

---

## 2. Origen y objetivos

El proyecto nace de una Práctica Académica Especial (PAE) con dos líneas de trabajo:

1. **Interoperabilidad:** diagnosticar qué entidades públicas colombianas han implementado interoperabilidad (X-Road u otros mecanismos) y evaluar su madurez según el Marco de Interoperabilidad de MinTIC.
2. **Grupos de interés (GOVStake 360):** construir un prototipo para identificar, mapear y gestionar los actores estratégicos de una entidad, con priorización y seguimiento del relacionamiento. Se basa en el modelo de la tesis doctoral *Liderazgo y grupos de interés* (Pantoja Ospina, Universidad Nacional, 2015).

La trazabilidad entre cada requisito del PAE y el código está en `MATRIZ_TRAZABILIDAD_INTEROPERABILIDAD.md` y `MATRIZ_TRAZABILIDAD_GOVSTAKE.md`.

---

## 3. Preparación para el lanzamiento

| Aspecto | Estado | Comentario |
|---|---|---|
| Funciones de las dos plataformas | ✅ Listo | Todos los módulos descritos en las secciones 5 a 7 funcionan en producción |
| Publicación y despliegue automático | ✅ Listo | Cada cambio aprobado se publica solo |
| Seguridad básica (acceso, roles, auditoría) | ✅ Listo | Faltan los refuerzos de la sección 9 antes del lanzamiento |
| Pruebas automáticas | ✅ Listo | 357 pruebas entre las dos plataformas |
| Documentación | ✅ Listo | Manuales de las dos plataformas, informe técnico-académico, diseño, matriz de variables, protocolo e índice, plan de tratamiento de datos, presentación y este informe |
| Datos de las entidades | 🟡 En curso | Están las 124 entidades y sus servicios; faltan los datos de detalle de cada una |
| Historial de la red | 🟡 En curso | Se guarda una foto mensual desde diciembre de 2026 |
| Valoración de las entidades en GOVStake 360 | ⏳ Planeado | Depende de la prueba piloto con ciudadanos |
| Validación con usuarios reales | 🟡 Instrumento listo | La sección «Validar la plataforma» mide utilidad, claridad, trazabilidad, valor para decidir y usabilidad (SUS); falta aplicarla a participantes |
| Infraestructura de producción | ⏳ Pendiente | Hoy usa planes gratuitos, con suspensión por inactividad |
| Conexión con fuentes oficiales | ⏳ Pendiente | Requiere autorización externa; hoy los conectores son simulados |

**Qué puede usarse hoy:** demostraciones, capacitación, revisión del diseño y pruebas internas.
**Qué no debe hacerse todavía:** tomar decisiones sobre entidades concretas a partir de las cifras de madurez o de las predicciones, ni presentarlas como diagnóstico oficial.

---

## 4. Arquitectura y tecnología

| Capa | Tecnología | Dónde corre |
|---|---|---|
| Interfaces web (3) | React 18, Vite, Tailwind CSS | Vercel |
| Servicios (2) | Python, FastAPI, SQLAlchemy, en contenedores Docker | Render |
| Bases de datos (2) | PostgreSQL | Neon |
| Asistente de IA | Modelos de lenguaje a través de OpenRouter | Servicio externo |
| Predicción | scikit-learn (regresión logística y bosque aleatorio) | Dentro del servicio de interoperabilidad |

Cada plataforma tiene su propio servicio y su propia base de datos. GOVStake 360 sincroniza las entidades públicas desde la plataforma de interoperabilidad, de modo que ambas trabajan sobre el mismo listado de 124.

- **Publicación:** cada cambio en la rama `main` se publica solo en Vercel y Render.
- **En local:** todo el entorno se levanta con un comando (`start-all.ps1`). Ver `MANUAL_LEVANTAR_PROYECTO.md`.
- **API pública de solo lectura:** `/api/v1/public/*` en ambos servicios, sin datos personales. La carpeta `ClienteAPI` trae un cliente de ejemplo.

Detalle en `DEPLOY.md` y `GUIA_EJECUCION.md`.

### Quién puede hacer qué

| Rol | Puede |
|---|---|
| **Usuario** | Consultar todos los módulos y descargar reportes |
| **Administrador** | Además: crear y modificar entidades, servicios, actores y evaluaciones; reentrenar el modelo; marcar el seguimiento de recomendaciones; unificar la madurez |
| **Público, sin cuenta** | Solo la API pública de lectura |

---

## 5. Plataforma de Interoperabilidad X-Road

| Módulo | Qué hace |
|---|---|
| **Dashboard** | Indicadores de la red y la **Red de interconexión X-Road** en tres vistas: en red (árbol con el Estado como núcleo), en mapa (Colombia con sus departamentos y las conexiones) y en 3D. Incluye recorrido automático, panel con las conexiones de lo seleccionado y el botón **Exportar reporte plataforma** |
| **Entidades** | Directorio de entidades. El administrador registra entidades con sus servicios mediante un formulario |
| **Matriz** | Servicios de intercambio por entidad y protocolo |
| **Mapa** | Entidades sobre el mapa, con filtros |
| **Evaluación** | Madurez por entidad en los cuatro dominios del Marco (técnico, semántico, organizacional y político-legal), con las **evidencias oficiales** de la entidad (FURAG, ITA y datos.gov.co) y el respaldo oficial de cada criterio |
| **Reportes** | Descarga de listados en CSV y Excel |
| **Análisis IA** | Predicción de conexión, recomendaciones y plan de acción por entidad (sección 7) |
| **Auditoría de seguridad** | Registro de accesos |

### Madurez estimada automáticamente

Al crear o modificar una entidad o un servicio, la plataforma calcula una estimación de madurez a partir de los datos registrados, organizada según los lineamientos `LI.IOP.*` del Marco. Usa cuatro niveles (Inicial, Básico, Intermedio y Avanzado) sobre un puntaje de 0 a 100. No reemplaza el autodiagnóstico oficial de MinTIC. La fórmula está en `METODOLOGIA_MADUREZ.md`.

### Evidencias oficiales (FURAG, ITA y datos.gov.co)

La plataforma consulta sola, cada 24 horas, tres fuentes oficiales con API pública: el **FURAG** de Función Pública (puntaje de Gobierno Digital y sus subíndices, entre ellos servicios ciudadanos digitales), el **ITA** de la Procuraduría (transparencia del portal web de cada entidad) y el **catálogo de datos.gov.co** (datasets publicados). En la base actual encuentra el FURAG de 118 de las 124 entidades, el ITA de 120 y datasets de unas 105. Los NIT de las entidades son los reales (116; las otras 8 no tienen NIT propio o están repetidas). Cada dato se muestra con el enlace al registro original. El puntaje de madurez no se calcula con ellas: se muestran al lado, criterio por criterio. El detalle está en `FUENTES_OFICIALES_INTEROPERABILIDAD.md`.

### Informe PDF de la plataforma

El botón **Exportar reporte plataforma** genera un PDF con portada, contenido, hasta diez secciones (resumen, conexión, madurez, servicios, directorio, entidades por conectar, evidencias oficiales, análisis con IA, metodología y política de seguridad), encabezado y pie con numeración. Se arma al pulsar el botón con los datos de ese momento, así que cada descarga refleja el estado actual, incluidas las evidencias oficiales más recientes.

---

## 6. GOVStake 360

| Módulo | Qué hace |
|---|---|
| **Fundamentos** | Explica el modelo teórico y sus límites |
| **Actores** | Registro y caracterización de actores, con sus variables de análisis |
| **Matriz** | Mapa de poder, legitimidad e influencia, y matriz de priorización |
| **Mitchell** | Clasificación de actores (definitivo, expectante, latente, no relevante) |
| **Compromisos** | Historial de compromisos con cada actor |
| **Relacionamientos** | Registro de interacciones |
| **Alertas** | Avisos por reglas sobre la valoración y por **cambios** entre una valoración y la anterior (posición o riesgo que se mueven 20 puntos o más, cambio de clasificación) |
| **Protocolo** | Guía de participación según el tipo de actor |
| **Reportes** | Informes para la toma de decisiones |
| **Dashboard** | Tablero con el índice de calidad del relacionamiento |
| **Evaluar actores y Resultados** | Cuestionario «Liderazgo y Grupos de Interés» y sus promedios anónimos (`CUESTIONARIO_STAKEHOLDERS.md`) |
| **Validar la plataforma** | Validación del prototipo por quienes lo usan, con resultados agregados |

El modelo y la clasificación se explican en `GOVSTAKE_MITCHELL.md`.

### Las 124 entidades y la prueba piloto con ciudadanos

GOVStake 360 tiene dos grupos de actores, y conviene no confundirlos:

- **10 actores del caso de demostración,** con sus variables asignadas. Sirven para mostrar cómo funcionan la priorización, la clasificación y las alertas.
- **124 entidades públicas,** sincronizadas desde la plataforma de interoperabilidad. Están cargadas pero **todavía no se han valorado**, y es una decisión del proyecto: su valoración saldrá de una **prueba piloto con ciudadanos** que se hará más adelante.

Mientras el piloto no se realice, la plataforma muestra esas 124 entidades como «no relevante» y «en monitoreo». Es el valor de partida de un actor sin variables; **no es un resultado ni una calificación** de esas entidades, y no debe leerse ni citarse como tal.

El instrumento de validación y el plan de tratamiento de datos ya existen (`INFORME_TECNICO_ACADEMICO_GOVSTAKE.md` §6 y `PLAN_TRATAMIENTO_DATOS.md`). Antes del piloto quedan por definir su fecha y su muestra, y obtener el aval docente del plan.

---

## 7. Análisis con IA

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

En la copia local de los datos (124 entidades, 8 de diciembre de 2026), el modelo acertó el 80,6 % de las entidades que no había visto, frente al 62,1 % de no usar modelo. Con 124 entidades la cifra depende de cómo se reparten los datos de prueba: en 30 repartos distintos estuvo entre 80,6 % y 88,7 %. En producción la cifra puede variar y se consulta en la propia página.

**Cómo leerlo:** el porcentaje de cada entidad indica cuánto se parecen sus datos a los de las entidades conectadas. No es una fecha ni una garantía de conexión.

---

## 8. Estado de los datos

Cifras de la API pública de producción, 8 de diciembre de 2026.

**Interoperabilidad X-Road**

| Indicador | Valor |
|---|---|
| Entidades registradas | 124 |
| Conectadas a X-Road | 77 (62,1 %) |
| En proceso de vinculación | 47 (37,9 %) |
| Servicios registrados | 170 |
| Madurez promedio (última evaluación) | 65,4 / 100 |
| Entidades por nivel | Inicial 23 · Básico 24 · Intermedio 0 · Avanzado 77 |

**GOVStake 360**

| Indicador | Valor |
|---|---|
| Actores registrados | 134 |
| Del caso de demostración, valorados | 10 (los 10 clasificados como definitivos; 4 de prioridad alta y 6 de prioridad media) |
| Entidades públicas, pendientes de valorar en el piloto | 124 |

**Cómo leer estas cifras**

- **Las 124 entidades son la cifra de referencia** del proyecto: coincide en la plataforma, en el informe académico y en el artículo. Es un **listado de trabajo** construido con información pública; ni el listado ni el estado de conexión de cada entidad (77 conectadas, 47 pendientes) están confirmados por una fuente oficial. Confirmarlos requiere la solicitud formal a la Agencia Nacional Digital, aún pendiente.
- **Los datos de detalle están por cargar.** En la revisión hecha sobre la copia local, ninguna entidad tenía registrados el responsable de TI ni los canales de contacto, y ningún servicio tenía estándares, documentación ni fecha de prueba.
- **La madurez registrada sigue al estado de conexión.** Las 77 entidades conectadas figuran en nivel Avanzado y no hay ninguna en Intermedio, lo que muestra que el dato viene de la carga inicial y no de una evaluación individual. La estimación automática da valores más bajos. El administrador puede unificar ambas escalas desde Análisis IA; conviene hacerlo después de cargar los datos de detalle.
- **Dos escalas de madurez.** El informe académico de mayo de 2026 reporta 2,3 sobre 5 en un modelo de cinco niveles; la plataforma usa hoy cuatro niveles sobre 100 puntos. No son comparables entre sí.

---

## 9. Seguridad y protección de datos

**Lo que ya está**

- **Acceso:** inicio de sesión con token (JWT), contraseñas con bcrypt y bloqueo tras cinco intentos fallidos.
- **Roles:** la validación se hace en el servidor (sección 4).
- **Auditoría:** se registran los accesos (usuario, acción, dirección IP y fecha).
- **Protecciones:** límite de 120 peticiones por minuto, cabeceras de seguridad HTTP y cifrado en tránsito.
- **Secretos:** las credenciales no están en el repositorio; se configuran en los paneles de Render y Vercel.
- **IA y datos personales:** al asistente y al modelo de lenguaje no se envían nombres de personas, correos ni teléfonos. La pantalla avisa cuando un dato sale hacia un servicio externo (OpenRouter).

**Lo que debe resolverse antes del lanzamiento**

- Rotar la clave de firma de sesiones y todas las credenciales usadas durante el desarrollo.
- Definir quiénes serán administradores y retirar las cuentas de demostración.
- Añadir segundo factor de autenticación para administradores y revocación de sesiones.
- Aprobar el plan de tratamiento de datos (`PLAN_TRATAMIENTO_DATOS.md`, ya redactado): finalidad, autorización de cada participante, anonimización, conservación y derechos del titular, conforme a la Ley 1581 de 2012. Falta el aval docente, el aviso de privacidad para participantes externos y automatizar el borrado al cierre. Los titulares ya pueden borrar sus propias respuestas.

Detalle en `SECURITY_HARDENING.md`.

---

## 10. Calidad

| Qué | Cantidad |
|---|---|
| Pruebas del servicio de interoperabilidad | 99 |
| Pruebas de la interfaz de interoperabilidad | 72 |
| Pruebas del servicio de GOVStake 360 | 146 |
| Pruebas de la interfaz de GOVStake 360 | 40 |
| **Total** | **357** |

Las pruebas corren en GitHub Actions en cada cambio (`pruebas.yml`) y un segundo flujo revisa que producción responda (`monitoreo.yml`). El Portal de Entrada no tiene pruebas automáticas.

Las interfaces se revisaron en escritorio y en una pantalla simulada de celular de 360 px. No se han probado en teléfonos reales ni con usuarios finales.

---

## 11. Cumplimiento del PAE

| Línea | Requisitos | Implementados | Parciales |
|---|---|---|---|
| Interoperabilidad | 26 | 24 | 2 |
| GOVStake 360 | 33 | 30 | 3 |

Los parciales no son funciones faltantes sino actividades externas: el derecho de petición y las entrevistas a responsables de TI, aplicar la validación a participantes (el instrumento ya está en la plataforma) y el aval docente del plan de tratamiento de datos. El detalle está en las dos matrices de trazabilidad.

---

## 12. Riesgos y limitaciones

| Riesgo o limitación | Efecto | Cómo se atiende |
|---|---|---|
| Datos de detalle sin cargar | El predictor decide sobre todo por el sector y las recomendaciones se repiten entre entidades | Carga y verificación de datos (fase 1) |
| Historial de un mes | La proyección usa un ritmo supuesto. La foto mensual se guarda cuando alguien abre Análisis IA | Acumular tres meses y programar la foto |
| Predicción sin comprobar en la realidad | Los aciertos se miden sobre los datos de hoy | Comparar lo predicho con lo ocurrido cuando haya historial |
| Cifras por defecto leídas como resultados | Las 124 entidades en GOVStake 360 podrían citarse como «no relevantes» | Aviso en este informe; valoración en el piloto |
| Conectores simulados | X-Road, Datos Abiertos y Carpeta Ciudadana no consultan las fuentes oficiales | Gestionar la autorización externa |
| Madurez estimada | Es una orientación; no observa la cultura organizacional ni la normatividad interna | Presentarla siempre como estimación |
| Planes gratuitos | Suspensión tras 15 minutos sin uso y cupo diario limitado del modelo de lenguaje | Pasar a planes de pago antes del lanzamiento |

---

## 13. Camino al lanzamiento

No hay fechas comprometidas. Las fases están en el orden recomendado, porque cada una apoya la siguiente.

**Fase 1 — Datos**
- Cargar y verificar los datos de cada entidad: responsable de TI, canales, estándares, documentación y pruebas de sus servicios.
- Unificar la escala de madurez con la estimación automática, una vez cargados.
- Dejar correr el historial mensual.

**Fase 2 — Prueba piloto con ciudadanos**
- Definir muestra, instrumento, autorización de los participantes y tratamiento de sus datos.
- Realizar el piloto y valorar las 124 entidades en GOVStake 360.
- Probar ambas plataformas con usuarios reales y en teléfonos.

**Fase 3 — Refuerzo**
- Aplicar los pendientes de seguridad de la sección 9.
- Pasar servicios y base de datos a planes sin suspensión, con copias de respaldo.
- Programar la foto mensual y la comparación automática entre lo predicho y lo ocurrido.
- Conectar con las fuentes oficiales, si se obtiene la autorización.

**Fase 4 — Lanzamiento**
- Revisar los criterios de abajo, actualizar la documentación y publicar.

### Criterios para lanzar

- [ ] Datos de detalle cargados y verificados en las 124 entidades.
- [ ] Una sola escala de madurez.
- [ ] Al menos tres meses de historial.
- [ ] Prueba piloto realizada y entidades valoradas en GOVStake 360.
- [ ] Credenciales rotadas, administradores definidos y cuentas de demostración retiradas.
- [ ] Política de tratamiento de datos aprobada.
- [ ] Infraestructura sin suspensión por inactividad y con respaldo.
- [ ] Pruebas con usuarios reales y en teléfonos, sin fallos graves abiertos.

---

## 14. Glosario

| Término | Significado |
|---|---|
| **X-Road** | Plataforma por la que las entidades públicas intercambian información de forma segura |
| **Interoperabilidad** | Capacidad de las entidades para intercambiar información y usarla |
| **Marco de Interoperabilidad** | Lineamientos de MinTIC, organizados en cuatro dominios: técnico, semántico, organizacional y político-legal |
| **Madurez** | Qué tan preparada está una entidad para intercambiar información, de Inicial a Avanzado |
| **Grupo de interés o actor** | Persona, organización o entidad que afecta o es afectada por las decisiones de una institución |
| **Clasificación de Mitchell** | Forma de ordenar los actores según su poder, legitimidad y urgencia |
| **Validación cruzada** | Forma de medir un modelo probándolo sobre datos que no usó para aprender |

---

## 15. Documentos relacionados

| Tema | Documento |
|---|---|
| Índice de toda la documentación | `00-INDICE.md` |
| Publicación en Internet | `DEPLOY.md` |
| Levantar el proyecto en local | `MANUAL_LEVANTAR_PROYECTO.md`, `GUIA_EJECUCION.md` |
| Uso de la plataforma | `MANUAL-USUARIO.md` (X-Road), `MANUAL_USUARIO_GOVSTAKE.md`, `TUTORIALES_EN_VIDEO.md` |
| Informe técnico-académico de GOVStake 360 | `INFORME_TECNICO_ACADEMICO_GOVSTAKE.md` |
| Diseño, variables, protocolo e índice | `DOCUMENTO_DISENO_GOVSTAKE.md`, `MATRIZ_VARIABLES_GOVSTAKE.md`, `PROTOCOLO_E_INDICE_RELACIONAMIENTO.md` |
| Tratamiento de datos | `PLAN_TRATAMIENTO_DATOS.md` |
| Socialización | `PRESENTACION_SOCIALIZACION_GOVSTAKE.pptx` |
| Cálculo de la madurez | `METODOLOGIA_MADUREZ.md` |
| Modelo de GOVStake 360 | `GOVSTAKE_MITCHELL.md` |
| Seguridad | `SECURITY_HARDENING.md` |
| Trazabilidad con el PAE | `MATRIZ_TRAZABILIDAD_INTEROPERABILIDAD.md`, `MATRIZ_TRAZABILIDAD_GOVSTAKE.md` |
| Informe académico | `INFORME_PRACTICA_ACADEMICA.md` |
| Artículo | `articulo_xroad_12p.tex` y `articulo_xroad_12p.pdf` |
