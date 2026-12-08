# Metodología de la evaluación de madurez de interoperabilidad

## 1. De dónde sale el modelo

La evaluación se basa en el **Modelo de Madurez del Marco de Interoperabilidad para Gobierno Digital**, de MinTIC (Dirección de Gobierno Digital, Subdirección de Estándares y Arquitectura de TI).

- Es un **autodiagnóstico**: cada entidad diligencia el formato Excel "Modelo de Madurez", lineamiento por lineamiento, y define acciones con responsable y plazo.
- Evalúa **cuatro dominios**: organizacional, político-legal, semántico y técnico.
- El instrumento oficial tiene **cinco niveles**: 1 Ausente, 2 Inicial, 3 Intermedio, 4 Consolidado y 5 Institucionalizado.
- MinTIC lo aplicó a 46 entidades nacionales entre 2021 y 2022: 10 en Ausente, 7 en Inicial, 19 en Intermedio, 9 en Consolidado y 1 en Institucionalizado.

### Lineamientos por dominio

| Dominio | Lineamientos | Criterio |
|---|---|---|
| Organizacional | LI.IOP.OG.04 | Liderazgo del Marco de Interoperabilidad |
| | LI.IOP.OG.05 | Cultura organizacional |
| | LI.IOP.OG.01, 02, 03 | Adecuación de procesos |
| Político-legal | LI.IOP.LG.01, 02 | Normatividad para el intercambio de información |
| | LI.IOP.LG.03 | Manejo de la información confidencial y personal |
| Semántico | LI.IOP.SM.01, 03, 04, 06 | Lenguaje común de intercambio de información |
| | LI.IOP.SM.02, 05 | Documentación de los servicios de intercambio |
| Técnico | LI.IOP.TE.01 | Uso de servicios ciudadanos digitales |
| | LI.IOP.TE.07 | Diseño funcional, diseño técnico, pruebas y despliegue de los servicios |
| | LI.IOP.TE.02 | Infraestructura tecnológica para el intercambio |

### Fuentes

- [Informe técnico y recomendaciones del Modelo de Madurez (MinTIC, diciembre de 2022)](https://lenguaje.mintic.gov.co/sites/default/files/archivos/Informe%20T%C3%A9cnico%20y%20Recomendaciones%20Modelo%20Madurez_0_0.pdf)
- [Resultados del análisis del Modelo de Madurez (MinTIC, diciembre de 2022)](https://lenguaje.mintic.gov.co/sites/default/files/archivos/ModeloMadurezPresentaci%C3%B3n_1.pdf)
- [Guía Modelo de Interoperabilidad GINFO-G-013 v2 (Agencia Nacional de Tierras, 2024)](https://ant.gov.co/sites/default/files/2025-02/documentos/archivos/ginfo-g-013-modelo-de-interoperabilidad-v2.pdf), tabla 4: lineamientos del formato.
- [Guía de uso del Marco de Interoperabilidad (Función Pública)](https://www.funcionpublica.gov.co/eva/admon/files/empresas/ZW1wcmVzYV83Ng==/imagenes/4495/guia_de_uso_marco_de_interoperabilidad.pdf)

## 2. Qué hace la plataforma

La plataforma **no aplica el cuestionario oficial**, porque sus respuestas solo las puede dar la entidad. Calcula una **estimación automática** con la evidencia que sí tiene registrada, organizada con los mismos dominios y lineamientos. Queda guardada con el evaluador `Estimación automática` y una nota que lo aclara.

La plataforma usa cuatro niveles (Inicial, Básico, Intermedio, Avanzado), no los cinco del instrumento oficial.

### Cuándo se calcula

| Evento | Resultado |
|---|---|
| Se crea una entidad | Se crea su estimación |
| Se crea una entidad **conectada a X-Road** | Antes de estimar se le asignan dos servicios del catálogo base de la plataforma |
| Se edita la entidad | Se recalcula |
| Se crea, edita o elimina un servicio de la entidad | Se recalcula |
| `POST /maturity/entity/{id}/estimate` | Se calcula a petición |
| `POST /maturity/assessments/generate-all` | Se calcula para todas las entidades activas |

Una evaluación registrada por una persona **nunca se sobreescribe**. Con `overwrite=true` la estimación se agrega como evaluación nueva y la anterior se conserva.

Los reportes Excel, los tableros y la API pública leen la última evaluación en cada consulta, así que reflejan el cambio de inmediato.

Las entidades se registran desde la pantalla **Entidades → Registrar nodo**, visible solo para el administrador. El catálogo base no se lee de X-Road (el conector de la plataforma es simulado): son servicios de referencia que el administrador debe revisar.

### Cómo se calcula

Cada criterio vale de 0 a 100. El dominio es el promedio ponderado de sus criterios y el puntaje global es el promedio simple de los cuatro dominios. Las proporciones se calculan sobre los servicios **activos** de la entidad.

| Dominio | Criterio | Peso | Evidencia |
|---|---|---|---|
| Técnico | Servicios ciudadanos digitales (TE.01) | 30 % | X-Road: conectada 100, en proceso 40, sin vincular 0 |
| | Diseño de los servicios (TE.07) | 20 % | Servicios con protocolo REST, SOAP o X-Road |
| | Pruebas (TE.07) | 15 % | Servicios con fecha de última prueba |
| | Despliegue (TE.07) | 20 % | Servicios con URL de acceso |
| | Infraestructura (TE.02) | 15 % | Código de miembro X-Road 100; conectada sin código 70; en proceso 40 |
| Semántico | Lenguaje común (SM.01, 03, 04, 06) | 35 % | Servicios con estándar semántico declarado |
| | Estandarización de datos (SM.01) | 25 % | Servicios con estándar de datos declarado |
| | Documentación (SM.02, 05) | 40 % | Servicios con URL de documentación (70 %) y descripción (30 %) |
| Organizacional | Liderazgo (OG.04) | 40 % | Responsable de TI: nombre 60, contacto 40 |
| | Adecuación de procesos (OG.01–03) | 40 % | 25 puntos por servicio activo, hasta 100 |
| | Cultura organizacional (OG.05) | 20 % | Sitio web, correo y teléfono institucionales (aproximación) |
| Político-legal | Normatividad (LG.01, 02) | 55 % | X-Road: conectada 100, en proceso 50 |
| | Información confidencial (LG.03) | 45 % | Servicios con estándar de seguridad declarado |

Niveles: 0–24 Inicial, 25–49 Básico, 50–74 Intermedio, 75–100 Avanzado.

Cada criterio por debajo de 50 agrega a las recomendaciones la acción que MinTIC propone para ese tema.

### Límites

- Los pesos y los umbrales son decisión del proyecto: MinTIC no publica una fórmula de puntuación.
- No se puede observar desde los datos la cultura organizacional, la apropiación interna ni la normatividad propia de la entidad.
- La estimación depende de qué tan completos estén los datos registrados. Una entidad sin servicios cargados obtiene un puntaje bajo aunque en la realidad esté más avanzada.

### Consultar el detalle

- `GET /api/v1/maturity/methodology`: criterios, lineamientos y pesos.
- `GET /api/v1/maturity/entity/{id}/estimate`: puntaje criterio por criterio de una entidad, sin guardar nada.

Código: `PAE 2026/BackendInteroperabilidad/app/services/madurez_automatica.py`.

## 3. Cómo la usa el análisis con IA

La página **Análisis IA** reutiliza esta misma fórmula; no tiene una escala propia.

- **Puntos de cada recomendación.** Para cada criterio que no está al 100 %, la ganancia es `(100 − avance) × peso del criterio ÷ 4 dominios`. Por eso, cumplir todas las acciones lleva la estimación a 100.
- **Simulador.** Suma las ganancias de las acciones marcadas a la estimación actual y aplica los mismos umbrales de nivel (25, 50 y 75).
- **Proyección.** La madurez promedio proyectada solo cambia por las entidades que se conectarían: para cada una se recalcula la estimación como si ya estuviera conectada.

### Dos escalas que pueden convivir

La cifra "última evaluación" es la que está guardada para la entidad; la "estimada por datos" se calcula en el momento. Coinciden cuando la última evaluación es la estimación automática. Si la última evaluación la registró una persona o viene de la carga inicial, pueden diferir.

El administrador puede igualarlas desde **Análisis IA → Niveles de madurez → Unificar con la estimación automática**. Esa acción agrega a cada entidad una evaluación nueva y conserva las anteriores. Los niveles pueden bajar, porque la estimación solo cuenta lo que está registrado.

Código: `PAE 2026/BackendInteroperabilidad/app/services/predictor.py`.
