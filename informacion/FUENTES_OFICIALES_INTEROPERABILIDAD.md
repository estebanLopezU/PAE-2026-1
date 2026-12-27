# Fuentes oficiales de la plataforma de Interoperabilidad

**Qué es:** la plataforma consulta sola cinco fuentes oficiales públicas. Tres muestran, al lado de la evaluación de madurez de cada entidad, lo que dicen de ella (con el enlace al registro original); una la ubica en el mapa en su dirección oficial y otra confirma que el NIT de una entidad nueva es real.

**Fecha:** 27 de diciembre de 2026.

---

## 1. Las cinco fuentes

| Fuente | Quién la publica | Qué mide | API pública |
|---|---|---|---|
| **FURAG** | Departamento Administrativo de la Función Pública | Puntaje de 0 a 100 de cada entidad en la Política de Gobierno Digital (MIPG) y sus subíndices. Vigencias 2022 a 2025 | `https://www.datos.gov.co/resource/daed-z4fw.json` · ficha: https://www.datos.gov.co/d/daed-z4fw |
| **ITA** (portal de transparencia) | Procuraduría General de la Nación | Índice de Transparencia y Acceso a la Información: cumplimiento de la sección de transparencia del sitio web de cada entidad (Ley 1712 de 2014). Periodos 2019 a 2026 | `https://www.datos.gov.co/resource/im79-n45d.json` · ficha: https://www.datos.gov.co/d/im79-n45d |
| **Catálogo de datos.gov.co** | MinTIC (Portal de Datos Abiertos del Estado) | Conjuntos de datos que publica cada entidad y su fecha de actualización | `https://api.us.socrata.com/api/catalog/v1` |
| **Directorio Georreferenciado de Entidades Públicas** | MinTIC | Dirección, municipio, latitud y longitud oficiales de 7.333 entidades públicas (por código SIGEP). Se usa para poner cada entidad y sus servicios en el mapa | `https://www.datos.gov.co/resource/kqut-4h4r.json` · ficha: https://www.datos.gov.co/d/kqut-4h4r |
| **SECOP II - Procesos de Contratación** | Agencia Nacional de Contratación Pública (Colombia Compra Eficiente) | NIT y nombre de las entidades que contratan. Junto con el ITA, confirma que el NIT de una entidad nueva es real | `https://www.datos.gov.co/resource/p6dx-8zbt.json` · ficha: https://www.datos.gov.co/d/p6dx-8zbt |

Subíndices del FURAG que se usan: Política de Gobierno Digital (POL07), Gobernanza (I11), Arquitectura (I13), Seguridad y privacidad de la información (I14), **Servicios ciudadanos digitales (I15, donde está la interoperabilidad)**, Cultura y apropiación (I16), Estado abierto (I18), Decisiones basadas en datos (I19) y Seguridad Digital (POL08).

Categorías del ITA que se usan: «9. Datos abiertos» y «15. Condiciones técnicas mínimas y de seguridad digital web».

## 2. Cómo se conecta cada entidad con su registro oficial

Cada fuente identifica a la entidad de otra forma: el FURAG por el **código SIGEP**, el ITA por el **NIT** y datos.gov.co por el **nombre con que publica**. Los nombres de la plataforma («Ministerio de TIC», «DIAN») no coinciden con los oficiales, así que la correspondencia de las 124 entidades se armó y **se revisó a mano** contra los listados oficiales. Está en `BackendInteroperabilidad/app/data/fuentes_oficiales.json`.

Resultado de la correspondencia:

| Fuente | Entidades encontradas (de 124) | Las que no aparecen |
|---|---|---|
| FURAG | 118 | Ecopetrol, ETB, Museo Nacional y Biblioteca Nacional (dependen de otras entidades o no reportan al FURAG), U. Nacional Sede Manizales (es una sede, no una entidad) y «Alcaldía de San Andrés» (San Andrés no tiene alcaldía) |
| ITA | 120 | Museo Nacional, Biblioteca Nacional, U. Nacional Sede Manizales y «Alcaldía de San Andrés» (Ecopetrol y ETB sí reportan al ITA; el Metro aparece como «Empresa de Transporte Masivo del Valle de Aburrá») |
| datos.gov.co | 103 a 107 | Entidades sin datasets atribuidos a su nombre (por ejemplo, Cali publica datasets sin atribución) |

| Ubicación oficial (Directorio Georreferenciado) | 116 | Ecopetrol, ETB, U. Francisco de Paula, U. Nacional Sede Manizales, Biblioteca Nacional, Museo Nacional y «Alcaldía de San Andrés» (no están en el directorio): conservan la ubicación anterior, sin inventar una nueva |

**Entidades nuevas:** al registrar una entidad pasa lo siguiente, sin intervención manual:
1. **El NIT se verifica** en el ITA y, si no está, en el SECOP II. Si el NIT no aparece en ninguna fuente oficial, la plataforma no deja registrarla (así no se registran entidades inventadas). Si las fuentes no responden, pide intentarlo más tarde. Lo mismo pasa si el administrador cambia el NIT de una entidad.
2. **Se buscan de inmediato** sus evidencias (FURAG, ITA, datos.gov.co) y su ubicación oficial, en segundo plano, sin esperar la actualización de cada 24 horas.
3. En el ITA se busca **primero por el NIT** (la llave más confiable) y solo si no está, por el nombre exacto. En el FURAG y datos.gov.co se busca por el nombre exacto; si no coincide, no la empareja: prefiere no mostrar evidencia a mostrar la de otra entidad (queda marcada como `automatico`).

## 3. Actualización automática

- El backend vuelve a consultar las fuentes (evidencias y ubicación) **cada 24 horas** (variable `FUENTES_SYNC_HORAS`; 0 la desactiva). Al arrancar, si la última consulta tiene más de 24 horas, consulta de inmediato.
- Cuando Función Pública publica una vigencia nueva del FURAG, la Procuraduría un periodo nuevo del ITA o una entidad un dataset nuevo, aparece en la siguiente consulta, sin cargar nada a mano. La plataforma toma siempre la vigencia o el periodo más reciente.
- El administrador puede pulsar **«Actualizar ahora»** en la Evaluación de madurez. Queda registrado en la auditoría.
- Si una fuente no responde, se conservan los datos anteriores y la consulta queda como «parcial» o «error» en la tabla `sincronizaciones_fuentes`.
- Una consulta completa tarda unos 3 minutos.

## 4. Dónde se ve

**Evaluación de madurez → panel «Evidencias oficiales»** (usuario y administrador):

- FURAG: puntaje de Gobierno Digital, vigencia, promedio del grupo par, historial por vigencia y subíndice de servicios ciudadanos digitales.
- ITA: índice, periodo y si es auditado por la Procuraduría o un autodiagnóstico reportado a ella.
- Datos abiertos: número de datasets, cuántos se actualizaron en los últimos 12 meses y los más recientes, con su enlace.
- En cada uno, «Ver registro oficial» abre el registro de la entidad en la fuente.

**Matriz técnica de criterios → columna «Respaldo oficial»:**

| Criterio | Dominio MinTIC | Fuente que lo respalda |
|---|---|---|
| Documentación de APIs | Técnico | **Ninguna**: ninguna fuente pública la mide. Siempre dice «Sin evidencia oficial» |
| Protocolos estándar | Técnico | FURAG · Arquitectura |
| Calidad de datos | Semántico | FURAG · Decisiones basadas en datos · ITA · Datos abiertos · datasets en datos.gov.co |
| Seguridad | Técnico | FURAG · Seguridad y privacidad · FURAG · Seguridad Digital · ITA · Seguridad del portal web |
| Política de interoperabilidad | Organizacional y político-legal | FURAG · Servicios ciudadanos digitales · FURAG · Gobernanza |
| Personal capacitado | Organizacional | FURAG · Cultura y apropiación |

**Informe PDF («Exportar reporte plataforma»):** nueva sección «Evidencias oficiales» con la cobertura de cada fuente, la tabla por entidad (FURAG, servicios ciudadanos digitales, ITA y datasets), las entidades sin evidencia y cómo leer las cifras. El PDF se arma al pulsar el botón, así que siempre trae los datos de ese momento. Si se filtra por sector, la sección se recalcula con las entidades del sector.

## 5. Lo que se implementó

| Parte | Archivo |
|---|---|
| Conector a las tres fuentes y actualización automática | `BackendInteroperabilidad/app/services/fuentes_oficiales.py` |
| Tablas `fuentes_entidad`, `evidencias_oficiales` y `sincronizaciones_fuentes` | `app/models/fuentes_oficiales.py` |
| API: `GET /api/v1/fuentes-oficiales/entidad/{id}`, `GET /resumen` (usuarios con sesión) y `POST /sincronizar` (solo administrador) | `app/api/v1/endpoints/fuentes_oficiales.py` |
| Correspondencia revisada de las 124 entidades | `app/data/fuentes_oficiales.json` |
| Panel y sellos de criterio | `FrontendInteroperabilidad/src/components/evaluacion/EvidenciasOficiales.jsx` · `pages/EvaluacionMadurez.jsx` |
| Sección del PDF | `src/services/informePdf.js` (`capituloFuentes`) · `pdfExportService.js` |
| Pruebas (sin salir a internet) | `tests/test_fuentes_oficiales.py` (8) · `src/test/fuentesOficiales.test.jsx` (5) |

Se probó también una consulta real contra las tres APIs: FURAG de 118 entidades, ITA de 118 y datasets de 103, en unos 3 minutos. Después se agregaron el Metro de Medellín y la U. Tecnológica del Chocó al ITA (120). Del ITA se toma el **último periodo de cada entidad**: no todas reportan en el mismo año (la U. Tecnológica del Chocó tiene 2025 como último).

## 5b. NIT reales de las entidades

Los NIT de las entidades eran de demostración (`899999000`, `899999001`…). Ahora son los reales, sin dígito de verificación, en el campo `nit` de `app/data/fuentes_oficiales.json`:

- **116 de las 124** tienen NIT real, tomado del ITA de la Procuraduría. Cuando el ITA lo trae con el dígito de verificación pegado (12 casos) se comprobó ese dígito con el algoritmo de la DIAN y se quitó. El de la Superintendencia de Salud (cortado en el ITA), el del Metro y el de la U. Tecnológica del Chocó se confirmaron en SECOP II (dataset `p6dx-8zbt`).
- **8 quedan sin NIT** por una razón concreta: Biblioteca Nacional y Museo Nacional son dependencias del Ministerio de las Culturas; U. Nacional Sede Manizales es una sede (usa el NIT de la Universidad Nacional); San Andrés no tiene alcaldía; y DNP, Contraloría, Procuraduría y Fiscalía están **repetidas** en la lista con otro nombre («DNP - Planeación», «CGR - Contraloría», «PGN - Procuraduría», «FGN - Fiscalía»).
- Al arrancar, el backend cambia los NIT de demostración por los reales (`corregir_nits`). No toca los NIT escritos a mano por el administrador ni los de entidades que no están en la lista revisada.
- **GOVStake 360** copia el NIT en cada sincronización con Interoperabilidad (cada 24 horas o con el botón del administrador), así que sus actores de tipo entidad pública reciben los NIT reales sin perder valoraciones.

## 6. Lo que estas fuentes NO dicen (y lo que falta)

- **El puntaje y el nivel de madurez no se calculan con estas fuentes.** Siguen siendo los registrados en la plataforma (en la base actual, datos de demostración del script de carga), y la pantalla lo dice. Las evidencias se muestran al lado, criterio por criterio. Ninguna de estas fuentes mide la madurez de interoperabilidad tal como la define el MinTIC, así que mezclarlas en la fórmula exigiría fijar pesos sin respaldo oficial.
- **No son el autodiagnóstico del Modelo de Madurez de Interoperabilidad de MinTIC.** El MinTIC solo publicó resultados agregados (46 entidades nacionales, 2021–2022). Los resultados por entidad se solicitan por **derecho de petición al MinTIC (Dirección de Gobierno Digital)**.
- **No son el registro de X-Road.** Qué entidades están conectadas, qué servicios publican y quién los consume lo tiene la **Agencia Nacional Digital**, y se solicita por **derecho de petición**. Hasta entonces, el estado conectada o pendiente y los servicios son los registrados en la plataforma.
- **Entrevistas a 3–5 responsables de TI** (fase 2 del PAE): actividad de campo pendiente.

Cuando lleguen las respuestas de la AND y del MinTIC, se cargan y reemplazan los estados, servicios y puntajes de demostración.
