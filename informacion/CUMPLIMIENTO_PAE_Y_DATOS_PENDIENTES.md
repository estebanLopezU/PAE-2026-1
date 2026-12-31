# Cumplimiento del PAE y datos que faltan para dejar de usar datos sintéticos

**Fecha:** 27 de diciembre de 2026
**Documentos oficiales revisados:**
- «Práctica Académica Especial» de **Interoperabilidad X-Road** (prof. Martín Alonso Pantoja Ospina, 16 semanas, 3 créditos).
- «PAE GOVStake 360: sistema inteligente de caracterización y gestión de grupos de interés públicos» (mismo profesor, 03/09/2026).

Leyenda: ✅ cumplido · ⚠️ cumplido con datos de demostración o a medias · ❌ falta.

> **En una frase:** el software que piden los dos documentos está construido y publicado. Lo que falta son **datos de campo**: lo que hay que pedir a la AND y al MinTIC, las entrevistas a responsables de TI y la validación con personas reales. Mientras no lleguen, parte de lo que muestra la plataforma de Interoperabilidad es de demostración.

---

## 1. PAE de Interoperabilidad X-Road

### 1.1 Objetivos

| Lo que pide el documento | Estado | Qué hay hoy | Qué falta |
|---|---|---|---|
| **Objetivo general:** mapeo diagnóstico de entidades que han implementado X-Road u otros estándares, evaluando su madurez según el Marco del MinTIC | ⚠️ | Plataforma completa con 124 entidades, mapa, red, madurez en 4 dominios y 4 niveles | Que el estado X-Road y la madurez salgan de fuentes oficiales (ver §3) |
| **OE1:** caracterizar el ecosistema conectado a Servicios Ciudadanos Digitales **consultando inventarios oficiales de la AND** y analizando nodos activos de X-Road | ❌ datos | La lista de entidades se armó con información pública. El estado «conectada / pendiente» es de demostración | **Derecho de petición a la AND** con el inventario de miembros X-Road y servicios |
| **OE2:** diagnosticar los dominios técnico y semántico en una muestra de entidades, analizando sus APIs y la calidad de sus datos | ⚠️ | Selector de muestra, analizador de APIs y validador semántico construidos. Evidencias oficiales reales del FURAG (arquitectura, seguridad, datos), del ITA y de datos.gov.co para 118 entidades | Datos reales de las APIs de la muestra (AND y entrevistas) y el autodiagnóstico del MinTIC |
| **OE3:** matriz de servicios y tablero que represente el flujo de información entre sectores, con brechas y oportunidades | ✅ software · ⚠️ datos | Matriz, dashboard con red por sectores, mapa, análisis de brechas, reporte PDF | Los servicios y las conexiones entre entidades son de demostración hasta tener los datos de la AND |

### 1.2 Cronograma

| Semanas | Actividad del documento | Estado | Detalle |
|---|---|---|---|
| 1–4 | Estudiar los dominios del Marco (legal, organizacional, semántico, técnico) | ✅ | `METODOLOGIA_MADUREZ.md`, lineamientos LI.IOP en `madurez_automatica.py` |
| 1–4 | Revisar el Portal de Datos Abiertos | ✅ | **Conexión real** a datos.gov.co: datasets de cada entidad, actualizados cada día (`FUENTES_OFICIALES_INTEROPERABILIDAD.md`) |
| 1–4 | **Derecho de petición a la AND y al MinTIC** con el listado de entidades vinculadas a SCD y al nodo central X-Road | ❌ | El generador de derechos de petición existe en la plataforma, pero **las peticiones no se han radicado**. Pendiente de hablar con el profesor |
| 5–8 | Seleccionar una muestra de entidades de diferentes sectores | ✅ | `sample_selector.py` |
| 5–8 | **Entrevistar a CIO o líderes de TI de 3 a 5 entidades** | ❌ | No se han hecho entrevistas |
| 9–12 | Aplicar el Modelo de Madurez del MinTIC (Inicial, Básico, Intermedio, Avanzado) | ⚠️ | El modelo, los niveles y la estimación automática están. **Los puntajes de las 124 evaluaciones son de demostración** (firmados «Auditor Real-Time»). Ahora cada criterio muestra su respaldo oficial (FURAG, ITA, datos.gov.co) |
| 9–12 | Identificar cuellos de botella | ✅ software · ⚠️ datos | Análisis de brechas y recomendaciones. Salen de las evaluaciones, que hoy son de demostración |
| 13–16 | Dashboard (el documento dice Power BI o Tableau) geográfico y por sectores con qué entidades «hablan entre sí» y qué servicios ofrecen en la **Carpeta Ciudadana** | ✅ / ⚠️ | Se hizo un tablero web propio (React), que cumple la misma función y está publicado. La red de quién habla con quién es de demostración. **La Carpeta Ciudadana no tiene API pública**: el conector no devuelve datos |
| 13–16 | Informe de recomendaciones técnicas | ✅ | `INFORME_PRACTICA_ACADEMICA.md`, reporte PDF, Análisis IA, artículo |

---

## 2. PAE de GOVStake 360

| Lo que pide el documento | Estado | Detalle |
|---|---|---|
| OE1: caracterizar los grupos de interés (ciudadanía, veedurías, concejos, servidores, empresas, universidades, medios, control, gobierno, cooperación) | ✅ | Tipos de actor y ramas del cuestionario |
| OE2: modelo de datos, variables y criterios de clasificación | ✅ | `MATRIZ_VARIABLES_GOVSTAKE.md`, 12 variables, Mitchell |
| OE3: prototipo con registro, mapa poder-legitimidad-influencia, matriz, tablero, compromisos y alertas | ✅ | Todo publicado, incluidas las alertas por cambio |
| OE4: validar con un caso piloto (**real autorizado o simulado**) evaluando utilidad, claridad, trazabilidad y valor | ⚠️ | El caso piloto es **simulado** (Tunja, 13 actores), lo que el documento permite. El instrumento de validación está en la plataforma. **Falta aplicarlo a por lo menos 5 personas** y anotar los resultados en `INFORME_TECNICO_ACADEMICO_GOVSTAKE.md` §7 |
| OE5: protocolo de participación e índice de calidad del relacionamiento | ✅ | `PROTOCOLO_E_INDICE_RELACIONAMIENTO.md` |
| Productos: plataforma, mapa y matriz, alertas, compromisos y tablero, protocolo e índice | ✅ | — |
| Productos: informe técnico-académico, manual, socialización | ✅ | Informe (§7 a la espera de resultados), manual, presentación de 12 diapositivas |
| Observación: consentimiento informado, permisos, anonimización y supervisión docente **antes de usar datos reales** | ⚠️ | `PLAN_TRATAMIENTO_DATOS.md` y consentimiento en los formularios. **Falta el aval del profesor al plan** antes de aplicar la validación |
| Evidencias sugeridas: diseño, prototipo, matriz de variables, manual, caso piloto, informe, presentación | ✅ | Todas existen. El caso piloto es simulado |
| Firmas y acta del comité | ✅ | Ya resueltas |

En GOVStake los datos de demostración están **permitidos** por el propio documento («datos simulados o un caso institucional autorizado»). Lo único pendiente con personas reales es la validación.

---

## 3. Inventario de datos sintéticos o de demostración

### 3.1 Interoperabilidad

| Dato que muestra la plataforma | ¿De dónde sale hoy? | ¿Es real? | Fuente real que lo reemplaza |
|---|---|---|---|
| Lista de 124 entidades, sector, departamento, ubicación | Lista armada con información pública | ✅ Las entidades existen, pero **4 están repetidas** con otro nombre (DNP, Contraloría, Procuraduría, Fiscalía) y «Alcaldía de San Andrés» no existe | Confirmarla con el inventario de la AND y depurar las repetidas |
| **Estado X-Road (conectada / pendiente)** | `scripts/seed_data.py`: **las primeras 77 de la lista quedan «conectadas» y el resto «pendientes»**, por posición en la lista | ❌ | **AND**: listado de miembros X-Road con estado y fecha de vinculación |
| NIT de cada entidad | **Corregido (27 dic. 2026):** NIT reales de 116 entidades, del ITA y SECOP II | ✅ | Las 8 restantes no tienen NIT propio (dependencias, una sede, una alcaldía que no existe) o están repetidas |
| Ubicación de cada entidad en el mapa | **Corregido (27 dic. 2026):** dirección y coordenadas oficiales de 116 entidades, del Directorio Georreferenciado del MinTIC (`kqut-4h4r`), actualizadas cada 24 h | ✅ | Las 8 que no están en el directorio conservan la ubicación anterior (aproximada) |
| Ubicación de los endpoints en el mapa | Antes: alrededor de la entidad con un desplazamiento al azar. **Ahora:** en la sede oficial de la entidad | ⚠️ | Los servicios siguen siendo de demostración hasta tener el inventario de la AND |
| Entidades nuevas registradas por el administrador | **Desde el 27 dic. 2026** el NIT se verifica en el ITA y el SECOP II; si no existe, no se deja registrar | ✅ | — |
| Servicios de cada entidad (nombre, protocolo, URL) | Aleatorios: «Servicio Consulta DIAN», `https://dian.gov.co/api/v2/endpoint` | ❌ | **AND**: servicios publicados en X-Road por cada entidad |
| Red de conexiones entre entidades | `scripts/seed_relationships.py`: reglas por sector | ❌ | **AND**: qué entidad consume qué servicio de cuál |
| Puntaje y nivel de madurez (124 evaluaciones) | **Corregido (29 dic. 2026):** antes eran números al azar del seed (82–98 «conectada», 12–42 «pendiente»). Ahora es la estimación con los criterios y pesos del modelo de MinTIC; la calificación oficial del MinTIC tiene prioridad cuando se cargue | ⚠️ (método real, datos de entrada aún de demostración) | **MinTIC**: autodiagnóstico del Modelo de Madurez de Interoperabilidad por entidad. Mientras tanto, **entrevistas** |
| Evidencias oficiales (FURAG, ITA, datasets) | APIs públicas, cada día | ✅ | — |
| Datasets en datos.gov.co | API pública | ✅ | — |
| Servicios en la Carpeta Ciudadana | El conector apunta a una API que no es pública: no devuelve datos | ❌ | **AND / MinTIC**: servicios de cada entidad en la Carpeta Ciudadana |
| Predicción de conexión (Análisis IA) | Modelo entrenado con el estado de demostración | ❌ (por herencia) | Se vuelve a entrenar solo cuando el estado X-Road sea el de la AND |
| Fecha de vinculación, notas de la ruta de integración | Las registra el administrador | Depende de lo registrado | AND |

**Indicadores afectados mientras falten estos datos:** tasa de conexión (77/124), madurez promedio, brechas, red, mapa por estado, predicción y las secciones correspondientes del PDF. La plataforma ya avisa que la ruta de integración es de demostración y que el puntaje no es una calificación oficial. **Falta avisarlo también en el dashboard y en el PDF** (ver §5).

### 3.2 GOVStake 360

| Dato | ¿Es real? | Comentario |
|---|---|---|
| Actores del caso Tunja (13) y sus valoraciones | Simulado | Permitido por el PAE |
| Respuestas de validación del prototipo | Faltan | Hay que aplicarla a 5 o más personas |
| Respuestas al cuestionario de actores | Las que se registren | Reales si las responden personas |

---

## 4. Lo que hay que pedir y hacer, en orden

### 4.0 A quién pedir permiso y qué da cada uno

| # | A quién | Qué tiene | ¿Da endpoints y conexiones entre entidades? |
|---|---|---|---|
| 1 | **Agencia Nacional Digital (AND): X-Road Colombia** | Entidades miembro y su estado, servicios publicados (endpoints, protocolo) y quién consume a quién (monitoreo y permisos de acceso) | ✅ **Sí, es la única.** Administra el servidor central de X-Road y articula los Servicios Ciudadanos Digitales (Decreto 620 de 2020) |
| 2 | **AND: Carpeta Ciudadana y Autenticación Digital** | Entidades vinculadas a esos servicios y volumen de trámites o consultas | ⚠️ Solo quién está vinculado, no las conexiones |
| 3 | **MinTIC: Dirección de Gobierno Digital** | Marco de Interoperabilidad, Lenguaje Común de Intercambio y autodiagnóstico de madurez | ❌ No, pero respalda la evaluación de madurez |
| 4 | **Función Pública: FURAG** | Lo público ya se usa. Por solicitud: respuestas detalladas de cada entidad a las preguntas de interoperabilidad | ❌ No, pero mejora la evaluación |
| 5 | **Las entidades** (entrevistas o cuestionario) | Lo que cada una declara: servicios que publica y a quién consume | ⚠️ Sí, pero declarativo y entidad por entidad |

**Por qué la plataforma no se conecta directamente a X-Road:** X-Road es una red cerrada. Solo la consulta quien es miembro, con un servidor de seguridad propio registrado ante la AND y un certificado de la institución. No hay una API pública de X-Road como las de datos.gov.co. Hoy el conector X-Road de la plataforma tiene la estructura completa, pero responde con datos de demostración.

### 4.1 Derecho de petición a la Agencia Nacional Digital (AND)
**Base legal:** art. 23 de la Constitución, Ley 1755 de 2015 y Ley 1712 de 2014. Plazo de respuesta: **10 días hábiles** para documentos e información. Se radica en el formulario PQRSD de la AND.

Pedir, por entidad (idealmente en Excel o CSV):
1. Listado de entidades miembro de X-Road Colombia, con NIT, código de miembro, estado (en producción, en pruebas, en trámite) y fecha de vinculación.
2. Servicios publicados en X-Road por cada entidad: nombre, protocolo (REST o SOAP) y fecha.
3. Servicios consumidos: qué entidad consume qué servicio y de quién (para la red).
4. Servicios de cada entidad integrados a la Carpeta Ciudadana Digital y entidades vinculadas a Autenticación Digital.
5. Si es posible, volumen mensual de transacciones por servicio.
6. Que todo venga agregado, sin datos personales ni contenido de los mensajes, solo para uso académico.

**Alternativa técnica (si la AND no entrega el reporte):** solicitar que la Universidad sea **miembro del ambiente de pruebas de X-Road**, con un servidor de seguridad propio. Así la plataforma consultaría en vivo los servicios publicados (metaservicios `listClients`, `listMethods`, `getOpenAPI`), pero **no** vería quién consume a quién, que solo conoce cada proveedor. Exige más trámite e infraestructura.

### 4.2 Derecho de petición al MinTIC (Dirección de Gobierno Digital)
1. Resultados por entidad del autodiagnóstico del **Modelo de Madurez de Interoperabilidad** (nivel y puntaje por dominio), última medición disponible.
2. Listado de entidades vinculadas a los Servicios Ciudadanos Digitales (si no lo entrega la AND).
3. Si existen, los resultados del Índice de Gobierno Digital por entidad que no estén en datos abiertos.

### 4.2b Solicitud a Función Pública (opcional)
1. Respuestas por entidad a las preguntas del FURAG sobre interoperabilidad y Servicios Ciudadanos Digitales (subíndice I15), última vigencia. Lo agregado ya es público y la plataforma lo consulta sola; esto daría el detalle pregunta por pregunta.

**Antes de radicar:** hablar con el profesor sobre si las peticiones se radican a nombre del estudiante o de la Universidad (con un oficio del profesor suelen responder mejor).

### 4.3 Entrevistas a 3–5 responsables de TI
- Escoger 3 a 5 entidades de sectores distintos con el selector de muestra.
- Guion corto: protocolos que exponen (REST, SOAP, X-Road), estándares semánticos, retos técnicos y organizacionales, y autoevaluación en los 4 dominios.
- Consentimiento informado y uso solo académico.
- Con eso se cargan **evaluaciones reales** de esas entidades, firmadas por quien entrevistó.

### 4.4 Validación de GOVStake 360
1. Pedir al profesor el aval de `PLAN_TRATAMIENTO_DATOS.md`.
2. Aplicar el cuestionario de validación de la plataforma a 5 o más personas.
3. Pasar los resultados reales a `INFORME_TECNICO_ACADEMICO_GOVSTAKE.md` §7 y a `MATRIZ_TRAZABILIDAD_GOVSTAKE.md` G5.

---

## 5. Lo que se puede hacer ya en la plataforma, sin esperar a nadie

| Acción | Efecto |
|---|---|
| ~~Reemplazar los NIT inventados por los reales~~ **Hecho:** 116 entidades con NIT real | Un dato sintético menos |
| ~~Ubicación oficial en el mapa~~ **Hecho:** 116 entidades con dirección y coordenadas del MinTIC | Otro dato sintético menos |
| ~~Aviso de datos de demostración~~ **Hecho (29 dic. 2026):** avisos «Datos de ejemplo» en la red, la Matriz y el Mapa; marca «Ejemplo» en los actores del piloto de GOVStake; estado «por verificar» en cada entidad | Nadie confunde demostración con oficial |
| ~~Importador~~ **Hecho (29 dic. 2026):** conector del inventario oficial (estado X-Road y madurez) con carga de archivo, dataset de datos.gov.co o API. Falta el de servicios y consumos, cuando se conozca el formato de la AND | Al llegar los datos, se cargan en minutos |
| ~~Redactar los derechos de petición~~ **Hecho:** `BORRADORES_CORREOS_PAE.md` (profesor, AND, MinTIC, validación y GOVStake). Falta el guion de entrevista | Listos para que el profesor los revise |

Cuando lleguen las respuestas, el orden es: cargar el inventario de la AND (estado, servicios y red), cargar la madurez del MinTIC y las entrevistas (las evaluaciones aleatorias «Auditor Real-Time» ya se borraron el 29 de diciembre), volver a entrenar la predicción y actualizar los documentos y los videos.

---

## 6. Resumen

| | Software | Datos reales |
|---|---|---|
| Interoperabilidad | ✅ completo y publicado | ⚠️ Reales: entidades, NIT, ubicación, FURAG, ITA y datos.gov.co. **Faltan** el estado X-Road, los servicios, la red y la Carpeta Ciudadana (AND), la madurez por entidad (MinTIC) y las entrevistas |
| GOVStake 360 | ✅ completo y publicado | ⚠️ Caso simulado (permitido). **Falta** la validación con 5 o más personas y el aval del plan de datos |

### Nivel de avance (autoevaluación al 27 de diciembre de 2026)

**Avance general: 7 de 10.** El software está casi completo; lo que falta son datos oficiales y trabajo de campo, que no dependen de programar más.

| Parte | Nota | Por qué |
|---|---|---|
| Software de las dos plataformas | 9/10 | Todo lo que piden los documentos del PAE está construido y publicado: mapa, red, madurez, matriz, alertas, compromisos, reportes PDF, IA, tutoriales en video, seguridad probada, marco normativo y actualización automática |
| Seguridad | 9/10 | Dos rondas de ataque, 13 fallas corregidas y protocolos documentados (`PROTOCOLOS_SEGURIDAD.md`). Falta activar las alertas de Dependabot en GitHub; no hay doble factor para administradores |
| Datos oficiales de Interoperabilidad | 5/10 | Reales: 124 entidades, NIT, ubicación, FURAG, ITA y datos abiertos. De demostración: estado X-Road, endpoints, red de conexiones y puntajes de madurez (dependen de la AND y del MinTIC) |
| Datos de GOVStake 360 | 7/10 | Los actores salen de las entidades reales; las respuestas a los cuestionarios serán reales cuando las personas respondan |
| Trabajo de campo del PAE | 3/10 | Faltan los derechos de petición a la AND y al MinTIC, las entrevistas a 3–5 responsables de TI y la validación con 5 o más personas |
| Documentación y artículo | 8/10 | Todo documentado. Falta compilar el PDF del artículo en Overleaf y agregar los resultados reales cuando lleguen |

**Para llegar a 9–10, en orden de impacto:**
1. Radicar los derechos de petición a la AND y al MinTIC (§4.1 y §4.2): reemplaza casi todo lo sintético.
2. Hacer la validación de GOVStake 360 con 5 o más personas y las entrevistas a responsables de TI (§4.3 y §4.4).
3. Cargar esos resultados en la plataforma, el informe técnico (§7) y las matrices de trazabilidad.

Detalle por requisito en `MATRIZ_TRAZABILIDAD_INTEROPERABILIDAD.md` y `MATRIZ_TRAZABILIDAD_GOVSTAKE.md`. Las fuentes oficiales conectadas están en `FUENTES_OFICIALES_INTEROPERABILIDAD.md`.

---

## 8. Plan de aquí en adelante (acordado el 29 de diciembre de 2026)

Objetivo: que la plataforma funcione con datos reales y **se mantenga al día sola** (conexión continua, no un archivo que se carga una vez).

### 8.1 Lo que se puede hacer sin esperar a nadie: ✅ hecho el 29 de diciembre de 2026
1. ✅ Avisos «Datos de ejemplo» en los servicios (Matriz y Mapa), en la red de relaciones y en los actores del piloto de GOVStake.
2. ✅ Revisión de contactos de TI inventados: la base local y el seed actual no tienen ninguno; la API pública no los expone. El archivo antiguo `app/seeds/entities.sql`, que traía contactos de ejemplo y nada usaba, se borró el 30 de diciembre.
3. ✅ Conector del inventario oficial (`app/services/inventario_oficial.py`):
   - Entradas intercambiables, sin cambiar código (`XROAD_FUENTE` / `MADUREZ_FUENTE`): archivo (CSV, Excel, JSON o `listClients` de X-Road) que sube el administrador, dataset de datos.gov.co, o API de la AND.
   - Las fuentes conectadas se consultan solas cada 24 horas (`INVENTARIO_SYNC_HORAS`). Cada carga queda registrada; si la fuente falla, se avisa y se mantienen los datos anteriores.
4. ✅ Entidad nueva en la lista oficial: se agrega sola (y GOVStake la toma en su sincronización diaria). Entidad que sale de la lista: queda como no vinculada y se reporta como «retirada».
5. ✅ Cada entidad verificada queda marcada con su fuente y su fecha; «Metodología y fuentes» muestra el avance y pasa el dato a «Oficial».
6. ✅ Madurez oficial del MinTIC: se carga igual y tiene prioridad sobre la estimación. Además, se reemplazaron las 124 calificaciones aleatorias del seed por la estimación con el modelo de MinTIC.
7. ✅ Pruebas automáticas del conector con archivos de ejemplo (sin tocar producción).
8. ✅ Borradores de los cinco correos: `BORRADORES_CORREOS_PAE.md`.

### 8.1b Mejoras del 30 de diciembre de 2026: ✅ hecho
1. ✅ Mapa rediseñado: grupos de entidades que se separan al acercar, ficha de cada entidad con su ubicación oficial y sus servicios dibujados alrededor de su sede; las entidades sin ubicación se listan aparte. Se actualiza solo con el Directorio del MinTIC y con el inventario de la AND; una entidad nueva busca enseguida su ubicación, FURAG e ITA.
2. ✅ Versión para celular revisada página por página en las tres plataformas (portal, logins, tablas, tableros, informe).
3. ✅ Se quitó del tablero de Interoperabilidad la cifra «SYS_STABLE 99.9 %», que no era un dato real.
4. ✅ Acceso de GOVStake igual al de Interoperabilidad (pedido del profesor): «Usuario» entra libre, sin correo ni contraseña; la validación sigue pidiendo cuenta.
5. ✅ «Evaluar actores» sin cuenta: quien responde verifica su correo con un código de 6 dígitos y marca «No soy un robot» (Google reCAPTCHA v2). No se pide la contraseña del correo (Google no permite comprobarla y sería un riesgo de suplantación).
   - ⏳ **Falta (estudiante), para que funcione en producción:** en Render (`govstake-api`) poner `SMTP_HOST=smtp.gmail.com`, `SMTP_USER`, `SMTP_PASSWORD` (contraseña de aplicación de un Gmail del proyecto, no la personal) y `SMTP_FROM`; y crear en google.com/recaptcha/admin unas claves **reCAPTCHA v2 «No soy un robot»** para `pae-govstake.vercel.app` y poner `RECAPTCHA_SITE_KEY` y `RECAPTCHA_SECRET_KEY`. Sin SMTP la página dice que la verificación aún no está activa.

### 8.2 Correos que se envían (estudiante), en este orden: pendiente
1. Al profesor: reunión, revisión de la metodología, oficio de la Universidad para las peticiones y constancia de la PAE.
2. A la AND (después de la reunión): lista de X-Road como dataset abierto en datos.gov.co; si no, acceso de solo lectura a una API o a los servicios de X-Road; si no, un CSV periódico.
3. Al MinTIC: calificaciones del Modelo de Madurez por entidad y dominio, mediciones posteriores a 2022 e instrumento vigente.
4. A 5 o más personas: encuesta de validación (se puede enviar ya).
5. A un líder o gestor real: valoración en GOVStake (se puede enviar ya).

### 8.3 Cuando lleguen las respuestas: pendiente
1. Conectar la fuente oficial: corregir estados, agregar las entidades faltantes y completar los 8 NIT.
2. Construir el importador de servicios y consumos con el formato de la AND; reemplazar los servicios y la red de ejemplo.
3. Cargar la madurez oficial.
4. Volver a entrenar el modelo de Análisis IA con los estados verificados.
5. Retirar los actores de ejemplo de GOVStake (con confirmación) y abrir el piloto ciudadano.
6. Volver a grabar solo los videos afectados, una sola vez: Tablero, Evaluación, Matriz y Mapa de Interoperabilidad, y el acceso de GOVStake (cambió el 30 de diciembre).

### 8.4 Cierre: pendiente
1. Medición real de conexión, solo con autorización de la AND.
2. Desglose final por niveles para el one-pager y la presentación (español e inglés).

