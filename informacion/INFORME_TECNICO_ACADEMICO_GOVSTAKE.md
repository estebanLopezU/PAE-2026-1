# GOVStake 360: Sistema inteligente de caracterización y gestión de grupos de interés públicos

## Informe técnico-académico de la Práctica Académica Especial

**Estudiante:** Esteban Lopez Usma · Administración de Sistemas Informáticos
**Profesor responsable:** Martín Alonso Pantoja Ospina
**Modalidad:** investigación aplicada · 16 semanas · 3 créditos
**Fecha de corte:** diciembre de 2026

---

## Resumen

GOVStake 360 es una plataforma web para que una entidad pública identifique, clasifique,
priorice y se relacione con sus grupos de interés. Cada actor se valora con 12 variables de 0 a
100. Con ellas la plataforma calcula:

- un índice de priorización;
- un índice de calidad del relacionamiento;
- la clasificación de Mitchell (definitivo, expectante, latente o no relevante), con el código
  PLU y la relevancia del modelo doctoral *Liderazgo y grupos de interés* (Pantoja Ospina, 2015);
- la expresión de liderazgo sugerida para cada actor.

Sobre esa base funcionan los demás módulos:
- alertas tempranas, incluidas las de **cambios** de posición, riesgo y clasificación entre
  valoraciones;
- historial de compromisos;
- bitácora de relacionamiento;
- protocolo de participación por tipo de actor;
- reportes;
- un cuestionario para que varias personas evalúen a los actores;
- un instrumento de **validación del prototipo**, que mide utilidad, claridad, trazabilidad,
  valor para la toma de decisiones y usabilidad (SUS).

La plataforma está publicada y tiene pruebas automáticas. Hoy trabaja con un caso simulado de 13
actores en Tunja (Boyacá) y con las 124 entidades públicas sincronizadas desde la plataforma de
Interoperabilidad. La validación con usuarios está lista para aplicarse. Sus resultados se
incorporan en la sección 7 cuando se realice.

## 1. Problema

Una gestión inadecuada de los grupos de interés genera:
- baja confianza institucional;
- conflictos no anticipados;
- participación simbólica;
- compromisos incumplidos;
- decisiones con información incompleta.

El mapeo de actores suele hacerse una vez, en una hoja de cálculo, y no se actualiza. El PAE
propone convertirlo en un **sistema de información** que sirva para planear, hacer seguimiento y
rendir cuentas.

## 2. Objetivos y cumplimiento

| Objetivo específico | Qué se entregó | Evidencia |
|---|---|---|
| **OE1.** Caracterizar los grupos de interés | 13 tipos de actor con alias (por ejemplo, contratistas dentro de servidores públicos y gobierno nacional dentro de entidades públicas). Cada tipo tiene sus ramas para el cuestionario | `tipos_actor.py`, `cuestionario/instrumento.py`, sección Actores |
| **OE2.** Modelo de datos, variables y criterios | 12 variables, 5 criterios de clasificación y 12 tablas | `MATRIZ_VARIABLES_GOVSTAKE.md`, `DOCUMENTO_DISENO_GOVSTAKE.md` |
| **OE3.** Prototipo funcional | 13 secciones: registro, mapa, matriz, tablero, compromisos y alertas, entre otras | https://pae-govstake.vercel.app, `MANUAL_USUARIO_GOVSTAKE.md` |
| **OE4.** Validar con un caso piloto (utilidad, claridad, trazabilidad, valor) | Caso simulado de Tunja e instrumento de validación en la sección «Validar la plataforma» | Sección 6 de este informe, `PLAN_TRATAMIENTO_DATOS.md` |
| **OE5.** Protocolo e índice transferibles | Protocolo de 13 tipos con ajustes, e índice con fórmula, ejemplo y lectura | `PROTOCOLO_E_INDICE_RELACIONAMIENTO.md` |

La trazabilidad requisito por requisito está en `MATRIZ_TRAZABILIDAD_GOVSTAKE.md`.

## 3. Marco conceptual

- **Teoría de los stakeholders** (Freeman, 1984): un actor es quien afecta o es afectado por las
  decisiones de la organización.
- **Modelo de relevancia** de Mitchell, Agle y Wood (1997): la relevancia depende de tres
  atributos, poder, legitimidad y urgencia. Su combinación da 8 tipos, que la plataforma agrupa
  en definitivo, expectante, latente y no relevante.
- **Modelo líder-stakeholder** (Pantoja Ospina, 2015):
  - lleva los atributos a una escala de 0 a 3 y forma el código PLU (64 casos);
  - pondera los atributos por apareamiento (13/30, 10/30 y 7/30);
  - relaciona la relevancia y la frecuencia de intentos de influencia con un continuo de
    expresiones de liderazgo: delegación, decisión conjunta, consulta y autocracia.
- **Usabilidad:** la escala SUS (Brooke, 1996) es un instrumento estándar de 10 ítems, y 68 es su
  promedio de referencia.

El detalle teórico y su implementación están en `GOVSTAKE_MITCHELL.md` y en la sección
Fundamentos de la plataforma.

## 4. Metodología

El trabajo siguió las cuatro fases del cronograma:

1. **Fundamentación y requisitos** (semanas 1 a 4): revisión del modelo doctoral, actores,
   fuentes y criterios éticos.
2. **Modelo de variables e indicadores** (semanas 5 a 8): variables, matriz de priorización,
   índice de relacionamiento y reglas de alertas.
3. **Diseño y construcción** (semanas 9 a 12): arquitectura, modelo de datos, experiencia de
   usuario y módulos.
4. **Validación y cierre** (semanas 13 a 16):
   - pruebas funcionales automáticas;
   - auditoría de cada video tutorial;
   - instrumento de validación;
   - documentos.

**Desarrollo:** incremental, con despliegue continuo. Cada cambio pasa pruebas automáticas
(GitHub Actions) antes de publicarse.

**Verificación del modelo:** las 64 combinaciones PLU de la tesis se comprueban una por una en
las pruebas (`tests/test_modelo.py`).

## 5. Resultados técnicos

### 5.1 Arquitectura

| Componente | Tecnología | Dónde corre |
|---|---|---|
| Interfaz | React 18, Vite y Tailwind | Vercel |
| Servicio | FastAPI y SQLAlchemy, en Docker | Render |
| Base de datos | PostgreSQL | Neon |
| Integraciones | Sincronización diaria con la plataforma de Interoperabilidad; asistente AgentGD con modelos de lenguaje (opcional) | — |

### 5.2 Módulos

Dashboard, Fundamentos, Actores (con historial), Matriz y Mapa, Mitchell, Compromisos,
Relacionamiento, Alertas, Protocolo, Reportes, Evaluar actores, Resultados de la evaluación y
Validar la plataforma. Hay además dos páginas públicas: «¿Qué es GOVStake 360?» y «Participa».

### 5.3 Alertas relacionales

El PAE pide alertas sobre **cambios** en posiciones, tensiones y riesgos. La plataforma combina
dos mecanismos:

- **Reglas sobre el estado actual:** riesgo alto o moderado, posición contraria, alta urgencia,
  baja participación, alto poder e influencia, presión frecuente y compromisos vencidos.
- **Comparación con la valoración anterior:**
  - una caída o una subida de 20 puntos o más en la posición;
  - un aumento de 20 puntos o más en el riesgo de conflicto;
  - un cambio de clasificación de Mitchell.

  El título de la alerta lleva los dos valores, por ejemplo «de 55 a 32». El historial del actor
  guarda la posición y el riesgo de cada valoración, de modo que el cambio queda trazable.

### 5.4 Calidad

- **Pruebas automáticas:**
  - backend de GOVStake: pytest, más de 140 pruebas;
  - interfaz: vitest;
  - las pruebas comprueban, entre otras cosas, que cada sección tenga guía, video y preguntas.
- **Revisión de videos:** un flujo de integración continua avisa cuando cambia el código de una
  sección cuyo video no se ha vuelto a grabar.
- **Ayuda en cada sección:** 13 videos narrados con «Parte 2 · A fondo», el panel «¿Preguntas?»
  y la guía «¿Cómo funciona?».

## 6. Caso piloto y validación

### 6.1 Caso simulado

13 actores de un proyecto en Tunja: alcaldía, concejo, veeduría, comunidad de barrio, empresa de
servicios públicos, universidad, medios, contraloría, junta de acción comunal, gobernación,
Presidencia, MinTIC y DNP. Tienen:
- valoraciones completas;
- compromisos, algunos vencidos;
- interacciones en la bitácora;
- encuestas de ejemplo.

Con este caso se verificó que cada módulo produce la salida esperada. Las verificaciones quedaron
grabadas y auditadas en los videos tutoriales.

### 6.2 Instrumento de validación

La sección «Validar la plataforma» aplica 18 afirmaciones con escala Likert de 1 a 5:

| Criterio del PAE | Afirmaciones |
|---|---|
| Utilidad | Sirve para identificar, clasificar y priorizar los grupos de interés · La usaría o recomendaría en una entidad pública |
| Claridad | Entiendo qué muestra cada sección y de dónde salen sus datos · Las guías, los videos y «¿Preguntas?» me ayudaron |
| Trazabilidad | Puedo seguir la historia de un actor (valoraciones, compromisos, interacciones) · Queda claro quién registró cada dato y cuándo |
| Valor para decidir | Las alertas y «Qué atender hoy» indican qué atender primero · Reportes, clasificación y protocolo apoyan decisiones concretas |
| Usabilidad | Los 10 ítems de la escala SUS |

El texto exacto está en `BackendGovstacke/app/cuestionario/validacion.py`.

**Puntajes:**
- **Criterio:** (promedio de sus dos afirmaciones − 1) ÷ 4 × 100.
- **SUS:** fórmula estándar. Lectura: ≥ 85 excelente, ≥ 72 buena, ≥ 68 aceptable.

**Protección de los participantes:**
- consentimiento obligatorio;
- no se pide el nombre;
- el titular puede editar y borrar su respuesta;
- el desglose por perfil aparece solo con 3 respuestas o más;
- los comentarios solo los ve el administrador.

### 6.3 Protocolo de aplicación

1. El docente asesor avala `PLAN_TRATAMIENTO_DATOS.md`.
2. Se convoca a un grupo mínimo de **5 personas**, con perfiles variados: estudiantes, docentes y
   servidores públicos.
3. Cada participante recibe una cuenta de usuario y recorre la plataforma con la guía y los
   videos, durante unos 20 minutos.
4. Responde la validación, en unos 5 minutos.
5. Se descarga el consolidado y se registra en la sección 7.

**Criterio de aceptación propuesto:** cada criterio del PAE ≥ 70 y SUS ≥ 68.

## 7. Resultados de la validación

*Pendiente de aplicación.* Al realizarla, aquí se registran:
- el número de participantes y sus perfiles;
- el puntaje de cada criterio;
- el SUS;
- los comentarios más frecuentes;
- los ajustes que se hagan a partir de ellos.

Los resultados se consultan en vivo en «Validar la plataforma» → «Resultados».

## 8. Consideraciones éticas

- **Uso de los datos:** la información de actores se maneja solo con fines académicos, de
  investigación y mejora institucional. No se usa para vigilancia ni para perfilamiento político.
- **Supervisión humana:** las clasificaciones y alertas son recomendaciones, y toda decisión la
  toma una persona.
- **Detalle:** el tratamiento de los datos personales está en `PLAN_TRATAMIENTO_DATOS.md`.

## 9. Limitaciones

- La validación con usuarios todavía no se ha aplicado. Las cifras de este informe vienen del
  caso simulado.
- Los pesos de los índices no se han calibrado con datos de campo.
- Dependencia, capacidad de movilización y canales se registran, pero no entran en los cálculos.
- La valoración es de un solo líder. La percepción colectiva, que sale del cuestionario, se
  muestra aparte.
- Infraestructura gratuita, con suspensión por inactividad.

## 10. Trabajo futuro

- Aplicar la validación y ajustar con sus resultados.
- Calibrar los pesos de los índices con un caso real autorizado.
- Incorporar las tres variables sin peso.
- Combinar la valoración del líder con la del cuestionario.
- Separar los datos por entidad, para que varias entidades puedan usar la misma instalación.
- Agregar notificaciones por correo de las alertas críticas.

## 11. Productos entregados

| Producto del PAE | Dónde |
|---|---|
| Plataforma web prototipo | https://pae-govstake.vercel.app |
| Mapa dinámico y matriz de priorización | Sección Matriz y Mapa |
| Alertas sobre cambios en posiciones, tensiones o riesgos | Sección Alertas |
| Historial de compromisos y tablero | Compromisos y Dashboard |
| Protocolo de participación e índice de relacionamiento | `PROTOCOLO_E_INDICE_RELACIONAMIENTO.md` |
| Informe técnico-académico | Este documento |
| Manual de usuario | `MANUAL_USUARIO_GOVSTAKE.md` y videos tutoriales |
| Documento de diseño | `DOCUMENTO_DISENO_GOVSTAKE.md` |
| Matriz de variables | `MATRIZ_VARIABLES_GOVSTAKE.md` |
| Caso piloto | Sección 6 y «Validar la plataforma» |
| Plan de tratamiento de datos | `PLAN_TRATAMIENTO_DATOS.md` |
| Presentación de socialización | `PRESENTACION_SOCIALIZACION_GOVSTAKE.pptx` |

## Referencias

- Brooke, J. (1996). SUS: A «quick and dirty» usability scale. En *Usability Evaluation in
  Industry*. Taylor & Francis.
- Congreso de la República de Colombia. Ley 1581 de 2012, de protección de datos personales.
- Congreso de la República de Colombia. Ley 1712 de 2014, de transparencia y acceso a la
  información pública.
- Freeman, R. E. (1984). *Strategic Management: A Stakeholder Approach*. Pitman.
- Mitchell, R. K., Agle, B. R. y Wood, D. J. (1997). Toward a theory of stakeholder
  identification and salience. *Academy of Management Review*, 22(4), 853–886.
- Pantoja Ospina, M. A. (2015). *Liderazgo y grupos de interés* (tesis doctoral). Universidad
  Nacional de Colombia.
