# ANÁLISIS DE INTEROPERABILIDAD EN EL SECTOR PÚBLICO COLOMBIANO
## Informe de Práctica Académica Especial

**Autor:** Esteban Lopez Usma  
**Carrera:** Administración de Sistemas Informáticos  
**Fecha:** 23 de Mayo de 2026

---

## RESUMEN EJECUTIVO

El presente estudio constituye un diagnóstico técnico y analítico sobre el estado actual de la interoperabilidad digital en el sector público de Colombia. La investigación se centró en el análisis de un listado de trabajo de 124 entidades públicas asociadas a la plataforma X-Road, evaluando su alineación con los marcos técnicos nacionales.

**Resultado principal:** El ecosistema de interoperabilidad nacional presenta actualmente un nivel de madurez promedio de **2.3 / 5.0**, lo que sitúa al país en un nivel de madurez "Básico".

**Logros técnicos:** Se ha desarrollado e implementado una plataforma tecnológica funcional que automatiza la evaluación de madurez institucional. Esta herramienta integra un motor de calificación basado en los lineamientos del Ministerio de Tecnologías de la Información y las Comunicaciones (MinTIC), permitiendo la geolocalización y visualización predictiva del estado de la interoperabilidad en el territorio nacional.

Los hallazgos indican que, a pesar de contar con un marco normativo y técnico robusto, la ejecución práctica enfrenta desafíos significativos, manifestándose brechas marcadas entre los diferentes sectores gubernamentales y las entidades de nivel territorial. Este trabajo consolida un listado de trabajo de entidades asociadas a los Servicios Ciudadanos Digitales, construido con información pública institucional. El listado **no ha sido confirmado por una fuente oficial**: es una base de datos técnica para futuras investigaciones, que debe verificarse antes de usarse para decisiones de política pública.

---

## METODOLOGÍA

La práctica académica se fundamentó en una metodología científica de carácter descriptivo y exploratorio, garantizando la trazabilidad y replicabilidad de los hallazgos:

| Categoría | Especificación |
|---|---|
| **Tipo de Estudio** | Descriptivo - Exploratorio |
| **Enfoque** | Mixto (Cuantitativo con análisis cualitativo de cumplimiento) |
| **Diseño** | Transversal con corte de información al 20 de marzo de 2026 |
| **Técnica principal** | Análisis documental oficial y auditoría técnica de servicios |
| **Herramienta** | Sistema de evaluación automatizada con motor de análisis IA |

### Fases metodológicas ejecutadas:

1.  **Fase 1: Recolección de datos públicos:** Construcción del listado de entidades a partir de información pública institucional (portal de datos abiertos, portales de transparencia y documentación técnica de X-Road). La solicitud formal de información a la Agencia Nacional Digital mediante derecho de petición queda como actividad pendiente.
2.  **Fase 2: Estructuración y Validación:** Cotejo de la información recolectada frente a fuentes de datos abiertos y portales de transparencia institucional.
3.  **Fase 3: Desarrollo del Instrumento de Medición:** Construcción de un motor de evaluación programático alineado estrictamente con el Modelo de Madurez de Interoperabilidad del MinTIC.
4.  **Fase 4: Evaluación de Seguridad y Hardening:** Implementación de protocolos de seguridad avanzada (JWT, cifrado bcrypt, aislamiento de infraestructura) para garantizar la integridad de los datos analizados.
5.  **Fase 5: Aplicación y Procesamiento:** Ejecución del análisis automático sobre las 124 entidades del ecosistema.
6.  **Fase 6: Visualización y Síntesis:** Desarrollo de la interfaz de visualización geoespacial y redacción de conclusiones técnicas.

La metodología empleada asegura que no se incorporen juicios de valor subjetivos, basando cada métrica en evidencia documental verificable.

---

## LIMITACIONES DEL ESTUDIO

Para garantizar el rigor académico, se identifican las siguientes limitantes en el alcance de la investigación:

1.  **Información de carácter público:** El análisis se limita exclusivamente a datos disponibles en portales de transparencia y servicios publicados. No se contempla el acceso a infraestructuras críticas privadas de las entidades.
2.  **Dinámica del ecosistema:** Dada la naturaleza evolutiva de la transformación digital, los datos reflejan el estado del sistema en la fecha de corte establecida.
3.  **Representatividad de la muestra:** El estudio se enfoca en un listado de trabajo de 124 entidades asociadas a X-Road, no confirmado oficialmente; tampoco está verificado el estado de conexión de cada una. Se reconoce la existencia de un universo mayor de entidades públicas que aún no se han integrado al marco nacional de interoperabilidad.
4.  **Verificación de disponibilidad:** El sistema valida la existencia y documentación de los servicios, pero no realiza pruebas de carga o estrés sobre la infraestructura operativa real de las entidades.

---

## TRABAJOS FUTUROS

A partir de los resultados obtenidos, se proponen las siguientes líneas de investigación técnica:

1.  Expansión del análisis hacia entidades territoriales de segundo y tercer nivel administrativo.
2.  Desarrollo de módulos de monitoreo de disponibilidad (uptime) en tiempo real para servicios críticos.
3.  Análisis predictivo de la demanda de servicios ciudadanos basado en patrones de consumo de datos.
4.  Estudios de costo-beneficio sobre la implementación de X-Road en entidades de baja madurez digital.
5.  Validación cualitativa mediante mesas técnicas con responsables de TI en las entidades analizadas.

---

## INTRODUCCIÓN

La transformación digital del Estado colombiano enfrenta un reto estructural: la creación de un ecosistema donde las entidades puedan intercambiar información de manera fluida y segura. La interoperabilidad no es simplemente un intercambio de bits, sino la capacidad organizacional de entender y utilizar los datos del otro para mejorar la eficiencia administrativa y la experiencia del ciudadano.

Colombia ha adoptado estándares de clase mundial, como la plataforma X-Road, y cuenta con un marco de interoperabilidad definido por el MinTIC. Sin embargo, la implementación efectiva varía drásticamente entre instituciones. Algunas lideran la vanguardia digital con servicios automatizados, mientras que otras se encuentran en fases incipientes de digitalización.

El problema central identificado es la ausencia de un diagnóstico independiente y actualizado que permita visualizar el estado real de la interoperabilidad. Este trabajo de práctica académica busca llenar ese vacío mediante la creación de una herramienta técnica que analice, califique y visualice el nivel de madurez institucional, permitiendo identificar cuellos de botella y sectores con mayor potencial de crecimiento.

---

## DATOS Y FUENTES DE INFORMACIÓN

La validez de este estudio reposa en el uso de información pública oficial de carácter institucional.

### Origen de la Información:

1.  **Listado de trabajo:** 124 entidades públicas asociadas a X-Road, construido por el autor con información pública institucional (fecha de corte: 20 de marzo de 2026). **No proviene de una respuesta oficial**: la solicitud formal a la Agencia Nacional Digital (derecho de petición) no se ha realizado, y es la forma de confirmar el listado y el estado de conexión de cada entidad.

2.  **Fuentes oficiales conectadas a la plataforma (diciembre de 2026):** la plataforma consulta sola, cada día, tres fuentes con API pública y muestra sus datos junto a la evaluación de cada entidad, con enlace al registro original: el FURAG de Función Pública (Política de Gobierno Digital y subíndice de servicios ciudadanos digitales), el Índice de Transparencia y Acceso a la Información (ITA) de la Procuraduría y el catálogo de datos.gov.co. Aparecen 118 de las 124 entidades en el FURAG y 120 en el ITA, y los NIT de las entidades son los reales. Estas fuentes no reemplazan el registro de X-Road ni el autodiagnóstico de madurez por entidad, que siguen pendientes del derecho de petición (ver `FUENTES_OFICIALES_INTEROPERABILIDAD.md`).

3.  **Fuentes consultadas:**
    - Portal de Datos Abiertos de Colombia (datos.gov.co).
    - Portales de Transparencia institucionales (Ley 1712 de 2014).
    - Documentación técnica de X-Road Colombia.

4.  **Cobertura Sectorial:** Se incluyen los sectores de Hacienda, Salud, Educación, Seguridad, Justicia, Ambiente, Infraestructura y Gobierno Central.

### Análisis de Discrepancia de Datos:

El listado de trabajo incluye entidades territoriales, hospitales, EPS y entidades descentralizadas, además de las del nivel nacional, para dar una visión más amplia del ecosistema. Su tamaño no debe compararse con cifras oficiales mientras no se confirme con la Agencia Nacional Digital.

**Estado de conexión en el listado:** de las 124 entidades, 77 figuran como conectadas y 47 como en proceso de vinculación. Esta clasificación es del conjunto de datos del proyecto y **no está verificada oficialmente**; la brecha del 38 % que resulta de ella es, por tanto, una cifra de trabajo.

---

## OBJETIVO GENERAL DE LA PRÁCTICA

El propósito fundamental de esta práctica es diagnosticar y documentar el estado real de la interoperabilidad digital en las entidades públicas colombianas, proporcionando una herramienta técnica para la evaluación objetiva del cumplimiento del modelo de madurez nacional.

Se busca trascender el discurso oficial mediante la verificación técnica de los servicios publicados, identificando los factores que limitan la integración efectiva de las instituciones al ecosistema de Servicios Ciudadanos Digitales.

---

## MARCO TEÓRICO Y CONCEPTUAL

### Concepto de Interoperabilidad
Se define como la capacidad de organizaciones heterogéneas para intercambiar información con el fin de lograr beneficios mutuos. Involucra no solo la conexión tecnológica, sino la coordinación de procesos y la armonización de conceptos legales y semánticos.

### El Marco de Interoperabilidad para Gobierno Digital
El MinTIC establece cuatro dominios fundamentales para la evaluación del estado de interoperabilidad:

| Dominio | Descripción Técnica |
|---|---|
| **Técnico** | Asegura la conectividad y seguridad de los sistemas (Uso de X-Road y protocolos estándar) |
| **Semántico** | Garantiza que el significado de los datos sea comprensible para todas las partes |
| **Organizacional** | Define la gobernanza, los equipos de trabajo y los procesos de colaboración |
| **Legal** | Establece la base normativa y el cumplimiento de leyes como la de Protección de Datos |

### Modelo de Madurez Institucional
El estudio aplica el modelo de madurez de 5 niveles definido oficialmente por el gobierno nacional:
1. **Inicial:** Reconocimiento incipiente de la necesidad de interoperar.
2. **Básico:** Definición de objetivos y primeros procesos técnicos.
3. **Intermedio:** Uso operativo de X-Road y servicios documentados.
4. **Avanzado:** Interoperabilidad integrada en la cultura organizacional.
5. **Optimizado:** Procesos en mejora continua basada en analítica de datos.

---

## PLATAFORMA TECNOLÓGICA Y ARQUITECTURA DE SEGURIDAD

Para sustentar el análisis, se diseñó el **Visor de Interoperabilidad del Estado Colombiano**, una plataforma full-stack que implementa los siguientes módulos y controles de seguridad:

### Componentes Funcionales:

1.  **Dashboard de Inteligencia de Negocio:** Visualización de KPIs nacionales y distribución sectorial.
2.  **Geolocalización Avanzada:** Mapa interactivo con filtros por madurez y departamento.
3.  **Motor de Análisis Predictivo IA:** Generación de recomendaciones y proyecciones de conectividad.
4.  **Matriz de Interacción:** Diagrama de relaciones entre entidades del ecosistema.
5.  **Generación de Reportes Automáticos:** Exportación de datos en formatos estándar (CSV/XLSX).

### Arquitectura de Seguridad Implementada (Security Hardening):

El sistema ha sido fortalecido mediante una auditoría de seguridad rigurosa, implementando las siguientes protecciones:

- **Autenticación Robusta:** Uso de JSON Web Tokens (JWT) para la gestión de sesiones seguras.
- **Control de Acceso basado en Roles (RBAC):** Diferenciación clara entre roles de Analista (Lectura) y Administrador (Gestión), previniendo acciones no autorizadas.
- **Protección de Datos en Reposo:** Cifrado de credenciales mediante algoritmos de hash de un solo sentido (bcrypt).
- **Aislamiento de Infraestructura:** El despliegue mediante Docker inhabilita la exposición pública de la base de datos, restringiendo el acceso exclusivamente al backend de la aplicación.
- **Prevención de Ataques:** Implementación de Rate Limiting para mitigar ataques de fuerza bruta y protecciones nativas contra inyección SQL y XSS.

---

### Acceso Público a la Plataforma (Despliegue en Producción)

Con el fin de garantizar la verificabilidad y replicabilidad exigidas, la plataforma se encuentra **desplegada y disponible en Internet de forma permanente (24/7)**, sin depender de infraestructura local:

| Componente | URL pública |
|---|---|
| **Portal de entrada (suite)** | https://pae-portal.vercel.app |
| **Visor de Interoperabilidad X-Road** | https://pae-interop.vercel.app |
| **GOVStake 360** | https://pae-govstake.vercel.app |
| **API Visor de Interoperabilidad** | https://xroad-api.onrender.com/api/docs |
| **API GOVStake 360** | https://govstake-api.onrender.com/api/docs |

**Arquitectura de despliegue:** los frontends (React/Vite) se alojan en **Vercel**; los microservicios (FastAPI, contenerizados con **Docker**) en **Render**; y la base de datos **PostgreSQL** en **Neon.tech** (servidor gestionado con cifrado en tránsito `sslmode=require`). El control de acceso por roles (JWT + bcrypt) y el bloqueo por fuerza bruta operan de forma idéntica en producción.

> Los backends usan el plan gratuito de Render, que **suspende el servicio tras 15 minutos sin tráfico**; el primer acceso posterior puede tardar hasta 50 segundos en responder. Este comportamiento no afecta la integridad de los datos ni las conclusiones del estudio.

---

## ESTRUCTURA DEL PROYECTO Y ORGANIZACIÓN TÉCNICA

El desarrollo del Visor de Interoperabilidad se organizó con una arquitectura **full-stack desacoplada**, separando responsabilidades entre frontend, backend y orquestación de infraestructura con Docker.

### Estructura general del repositorio

```text
PAE-2026-1/
├── INFORME_PRACTICA_ACADEMICA.md
└── PAE 2026/
    ├── docker-compose.yml
    ├── docker-compose.override.yml
    ├── README.md
    ├── GUIA_EJECUCION.md
    ├── SECURITY_HARDENING.md
    ├── backend/
    └── frontend/
```

### Estructura del backend

```text
backend/
├── Dockerfile
├── requirements.txt
├── .env
├── app/
│   ├── main.py
│   ├── config.py
│   ├── database.py
│   ├── security.py
│   ├── api/
│   ├── models/
│   ├── schemas/
│   ├── services/
│   └── seeds/
├── scripts/
│   ├── seed_data.py
│   ├── seed_relationships.py
│   └── add_entities.py
└── reports/
```

**Organización funcional del backend:**

- `app/main.py`: punto de entrada de la API y configuración de arranque.
- `app/api/`: definición de endpoints y lógica de exposición de servicios.
- `app/models/`: modelos de datos de dominio para persistencia.
- `app/schemas/`: contratos de entrada/salida para validación y serialización.
- `app/services/`: lógica de negocio y procesamiento del motor de evaluación.
- `app/security.py`: componentes de autenticación/autorización y controles de seguridad.
- `scripts/`: utilidades de carga inicial y mantenimiento de datos.

### Estructura del frontend

```text
frontend/
├── Dockerfile
├── package.json
├── vite.config.js
├── tailwind.config.js
├── index.html
├── public/
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── components/
    ├── pages/
    ├── services/
    ├── contexts/
    ├── i18n/
    └── styles/
```

**Organización funcional del frontend:**

- `src/pages/`: vistas principales del sistema (dashboard, análisis, visualizaciones).
- `src/components/`: componentes reutilizables de interfaz.
- `src/services/`: capa de consumo de API y manejo de datos remotos.
- `src/contexts/`: estado global de la aplicación y proveedores de contexto.
- `src/i18n/`: internacionalización y textos multilenguaje.
- `src/styles/`: estilos globales y personalizaciones visuales.

### Estructura de despliegue e infraestructura

La carpeta raíz de `PAE 2026/` centraliza la orquestación con Docker:

- `docker-compose.yml`: definición de servicios (frontend, backend y dependencias).
- `docker-compose.override.yml`: configuración adicional para entornos de desarrollo.
- `SECURITY_HARDENING.md`: lineamientos de endurecimiento de seguridad aplicados al despliegue.

Esta separación por capas favorece la mantenibilidad, escalabilidad y seguridad del sistema, permitiendo evolucionar cada componente (interfaz, lógica de negocio y despliegue) de forma independiente y controlada.

---

## HALLAZGOS Y RESULTADOS PRINCIPALES

Tras la aplicación del motor de evaluación sobre la muestra de 124 entidades, se obtuvieron los siguientes resultados:

1.  **Nivel de Madurez Nacional:** El promedio ponderado es de 2.3, categorizando al país en nivel Básico.
2.  **Liderazgo Sectorial:** El sector de Hacienda y Finanzas presenta la mayor madurez (3.8), impulsado por la DIAN y el Ministerio de Hacienda.
3.  **Brecha de Implementación:** El 32% de las entidades registradas se encuentran aún en Nivel 1 (Inicial), demostrando que el registro administrativo no siempre implica capacidad técnica instalada.
4.  **Debilidad Semántica:** Se identificó que el dominio semántico es el punto con menor puntaje a nivel global, lo que indica que, aunque existe conectividad física, la armonización de diccionarios de datos sigue siendo el mayor reto.

---

## CONCLUSIONES

1. Colombia posee una base técnica sólida con X-Road, pero requiere acelerar la capacitación organizacional en entidades de nivel territorial.
2. La seguridad de la información ha pasado a ser un componente crítico; la implementación de controles de acceso y cifrado es fundamental para la confianza en el ecosistema.
3. El motor de evaluación desarrollado demuestra que es posible automatizar la auditoría de cumplimiento normativo, reduciendo la carga administrativa de las entidades.
4. La interoperabilidad digital es el motor de la eficiencia del Estado, y este diagnóstico sirve como hoja de ruta para priorizar inversiones tecnológicas en los sectores más rezagados.

---

## REFERENCIAS Y EVIDENCIAS
1   **Agencia Nacional Digital (AND). *Datos y documentación pública de interoperabilidad* (2025)**
2.  **Ministerio de TIC.** Marco de Interoperabilidad para Gobierno Digital. Edición 2025.
3.  **Congreso de la República.** Ley 1581 de 2012 (Protección de Datos Personales).
4.  **Departamento Administrativo Nacional de Estadística (DANE).** Directorio de Entidades Públicas 2025.
5.  **Agencia Nacional Digital.** Guía Técnica de Implementación X-Road Colombia.

*Este informe constituye la entrega final de la Práctica Académica Especial y cuenta con todas las evidencias técnicas almacenadas en el sistema de auditoría de la plataforma.*

---

## ANEXO (Septiembre 2026): Extensión de la plataforma — GOVStake 360

Como segunda fase de la práctica, la plataforma evolucionó de un visor único a una **suite multi-plataforma de gobierno digital**:

- **Portal de entrada** (puerto 3000): landing unificada de acceso a las dos plataformas.
- **GOVStake 360** (puertos 3002/8002): nuevo sistema inteligente de caracterización y gestión de grupos de interés públicos, con registro de actores, 10 variables de análisis, mapa poder-legitimidad-influencia, matriz de priorización, tablero de relacionamiento, historial de compromisos, alertas relacionales, protocolos de participación por tipo de actor y reportes para la toma de decisiones.
- **AgentGD**: chatbot de IA (OpenRouter, modelo gratuito) integrado en ambos dashboards como asistente flotante que analiza los datos reales de cada base de datos.
- **Seguridad reforzada**: autenticación JWT con usuarios en base de datos (bcrypt), control de roles admin/usuario, bloqueo por fuerza bruta y auditoría de accesos en ambos microservicios.

Toda la suite opera con arquitectura de microservicios (FastAPI + React + PostgreSQL) orquestada con Docker.

### URLs de producción de la suite (Septiembre 2026)

- **Portal de entrada:** https://pae-portal.vercel.app
- **GOVStake 360:** https://pae-govstake.vercel.app (API: https://govstake-api.onrender.com)
- **Visor de Interoperabilidad X-Road:** https://pae-interop.vercel.app (API: https://xroad-api.onrender.com)

El despliegue en la nube (Vercel + Render + Neon.tech PostgreSQL) permite el acceso permanente sin depender de infraestructura local; la guía técnica de despliegue y las credenciales de producción se documentan en `DEPLOY.md`.

---

## ANEXO (Diciembre 2026): Funciones nuevas y estado actual de los datos

Después de la entrega de mayo y de la extensión de septiembre, la plataforma de interoperabilidad incorporó:

- **Estimación automática de madurez** al crear o modificar entidades y servicios, organizada según los lineamientos `LI.IOP.*` del Marco de Interoperabilidad (`METODOLOGIA_MADUREZ.md`).
- **Red de interconexión** en tres vistas: en red, en mapa de Colombia por departamentos y en 3D.
- **Informe PDF de la plataforma**, generado con los datos del momento.
- **Análisis con IA** sobre datos reales: predictor de conexión medido con validación cruzada, proyección a 12 meses, recomendaciones con los puntos que aportan, simulador, seguimiento, medidor de calidad de datos, historial mensual y plan de acción en PDF por entidad.
- **API pública de solo lectura** y pruebas automáticas en cada cambio.

### Sobre las cifras de este informe

El número de entidades del informe es el mismo que registra la plataforma: **124**. Lo que cambió desde mayo es la escala de madurez: el cuerpo del informe usa un modelo de cinco niveles (promedio de 2,3 sobre 5, corte del 20 de marzo de 2026) y la plataforma estima hoy la madurez en cuatro niveles sobre 100 puntos. Estado de la plataforma:

| Indicador | Plataforma al 8 de diciembre de 2026 |
|---|---|
| Entidades registradas | 124 |
| Conectadas a X-Road | 77 (62,1 %) |
| En proceso de vinculación | 47 |
| Servicios registrados | 170 |
| Escala de madurez | Cuatro niveles (Inicial, Básico, Intermedio, Avanzado), puntaje de 0 a 100 |
| Madurez promedio | 65,4 / 100 |

Los dos puntajes de madurez no son comparables entre sí, porque usan escalas distintas. El estado actual, sus limitaciones y lo que falta para la operación oficial están en `INFORME_OFICIAL_PLATAFORMA.md`.
