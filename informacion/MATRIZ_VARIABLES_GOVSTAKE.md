# Matriz de variables de análisis — GOVStake 360

**Producto del PAE:** objetivo específico 2 («Definir el modelo de datos, las variables de análisis
y los criterios de clasificación de stakeholders públicos»).
**Fuente de verdad:** `PAE 2026/BackendGovstacke/app/models/actor_variables.py` y
`app/models/__init__.py`. Si el código cambia, esta matriz debe actualizarse.

## 1. Cómo se valoran

- Cada actor tiene **una valoración**, que registra el **administrador** en Actores → «Valorar».
- Todas las variables van de **0 a 100**.
- Cada valoración guarda quién la hizo y cuándo, y deja una «foto» en el historial del actor.
- Un actor sincronizado desde Interoperabilidad llega con todas sus variables en 0. Queda
  **«sin valoración del líder»** y no entra en reglas ni alertas hasta que alguien lo valore.

## 2. Las 12 variables

Las 10 primeras son las que pide el documento del PAE. Urgencia y frecuencia de intentos de
influencia vienen del modelo de Mitchell, Agle y Wood (1997), aplicado en la tesis de
Pantoja Ospina.

| # | Variable | Qué mide | 0 significa… | 100 significa… | Dónde se usa |
|---|---|---|---|---|---|
| 1 | **Poder** | Capacidad de influir o imponer decisiones | Ninguna capacidad | Puede imponer su voluntad | Priorización (25 %), relacionamiento (+30 %), Mitchell (peso 13/30), alerta «alto poder e influencia», mapa |
| 2 | **Legitimidad** | Reconocimiento social, jurídico o institucional de sus demandas | Demandas sin reconocimiento | Plenamente reconocidas | Priorización (25 %), relacionamiento (+20 %), Mitchell (peso 10/30) |
| 3 | **Influencia** | Impacto real en las decisiones públicas | Sin impacto | Determina decisiones | Priorización (25 %), alerta «alto poder e influencia», mapa |
| 4 | **Interés** | Interés en las decisiones de la entidad | Indiferente | Interés máximo | Priorización (25 %), relacionamiento (+25 %), mapa poder × interés |
| 5 | **Dependencia** | Cuánto depende el actor de la entidad | Independiente | Totalmente dependiente | Se registra y se muestra en la ficha del actor y en AgentGD (ver sección 4) |
| 6 | **Capacidad de movilización** | Capacidad de convocar personas o recursos | Ninguna | Moviliza masivamente | Se registra y se muestra en la ficha del actor y en AgentGD (ver sección 4) |
| 7 | **Posición** | Postura frente a los proyectos o políticas | Oposición total | Apoyo total | Relacionamiento (penaliza 15 % de lo que falte para 100), alertas «posición contraria» y «posición empeoró o mejoró», ajustes del protocolo |
| 8 | **Historial de participación** | Participación previa en espacios de la entidad | Nunca participa | Participa siempre | Relacionamiento (+25 %), alerta «baja participación» |
| 9 | **Riesgo de conflicto** | Probabilidad de conflicto con la entidad | Sin riesgo | Conflicto inminente | Relacionamiento (penaliza 20 %), alertas de riesgo alto, moderado y en aumento, semáforo, prioridad del protocolo |
| 10 | **Canales de relacionamiento** | Qué tan adecuados son los canales disponibles | Sin canales | Canales óptimos | Se registra y se muestra; los canales recomendados por tipo están en el protocolo (ver sección 4) |
| 11 | **Urgencia** | Sensibilidad al tiempo y criticidad de lo que exige | No apremia | Exige respuesta inmediata | Mitchell (peso 7/30), alerta «alta urgencia», semáforo |
| 12 | **Frecuencia de intentos de influencia** | Presión repetida del actor | Nunca presiona | Presiona constantemente | Expresión de liderazgo sugerida, alerta de alta frecuencia |

## 3. Criterios de clasificación que se calculan con ellas

| Resultado | Fórmula o regla | Cortes |
|---|---|---|
| **Índice de priorización** | (poder + legitimidad + influencia + interés) ÷ 4 | Alta ≥ 75 · media ≥ 50 · baja ≥ 25 · si no, monitoreo |
| **Índice de calidad del relacionamiento** | 0,30·poder + 0,20·legitimidad + 0,25·interés + 0,25·historial − 0,20·riesgo − 0,15·(100 − posición), acotado entre 0 y 100 | Ver `PROTOCOLO_E_INDICE_RELACIONAMIENTO.md` |
| **Clasificación de Mitchell** | Poder, legitimidad y urgencia se convierten en niveles: 0–24 nula, 25–49 baja, 50–74 media, 75–100 alta. Un atributo está presente desde el nivel bajo | 3 atributos: definitivo · 2: expectante · 1: latente · 0: no relevante |
| **Código PLU y relevancia** | Niveles de poder, legitimidad y urgencia (por ejemplo, 3-3-2). Relevancia = 13/30·P + 10/30·L + 7/30·U, en escala 0 a 3 | Nula ≤ 0,22 · baja ≤ 1,00 · media-baja hasta 1,47 · media-alta hasta 1,97 · alta ≥ 2,00 |
| **Expresión de liderazgo sugerida** | Relevancia más frecuencia de intentos de influencia | Delegación, decisión conjunta, consulta o autocracia, con un porcentaje de confianza entre 50 y 90 % |

El detalle del modelo de Mitchell está en `GOVSTAKE_MITCHELL.md`.

## 4. Limitación: tres variables sin peso en los cálculos

**Dependencia**, **capacidad de movilización** y **canales de relacionamiento** se registran,
se guardan con la valoración y se muestran, pero hoy **no entran en ningún índice ni regla**.

- **Por qué:** los índices se calibraron con las variables del modelo de la tesis (poder,
  legitimidad, urgencia, interés, posición, riesgo e historial). No había un criterio validado
  para darles peso a estas tres.
- **Trabajo futuro:** usar la capacidad de movilización para agravar el riesgo de conflicto, la
  dependencia para elegir canales de concertación, y los canales para avisar cuando un actor
  prioritario no tiene canales adecuados. Cada cambio debe validarse con el caso piloto antes de
  incorporarse.
