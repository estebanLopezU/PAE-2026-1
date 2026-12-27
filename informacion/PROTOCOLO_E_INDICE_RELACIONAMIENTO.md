# Protocolo de participación e índice de calidad del relacionamiento — GOVStake 360

**Producto del PAE:** «protocolo de participación de stakeholders públicos» e «índice de
calidad del relacionamiento institucional».

Este documento es **transferible**: una entidad puede aplicarlo aunque no use la plataforma.
La plataforma lo aplica de forma automática; el código fuente es
`BackendGovstacke/app/api/v1/endpoints/protocolo.py` y `app/models/__init__.py`.

---

## Parte A · Protocolo de participación

### A.1 Ciclo de aplicación

1. **Identificar** al actor y su tipo (13 tipos: ciudadanía, organización civil, veeduría,
   concejo, servidor público, empresa, medio de comunicación, universidad, entidad de control,
   cooperación internacional, gobierno local, gobierno departamental y entidad pública).
2. **Valorar** sus 12 variables de 0 a 100 (ver `MATRIZ_VARIABLES_GOVSTAKE.md`).
3. **Clasificar**: índice de priorización, tipo de Mitchell, relevancia y expresión de liderazgo.
4. **Aplicar el protocolo de su tipo** (A.2), con los **ajustes** de A.3.
5. **Registrar** cada interacción en la bitácora de relacionamiento y cada acuerdo como
   compromiso con responsable y fecha.
6. **Hacer seguimiento** con las alertas y los indicadores del tipo. **Revalorar** al menos cada
   trimestre o después de un hecho relevante; la plataforma avisa si la posición o el riesgo
   cambian 20 puntos o más.

### A.2 Protocolo base por tipo de actor

Cada tipo define objetivo, canales, frecuencia, formato, requisitos de habilitación, nivel de
incidencia e indicadores. Resumen:

| Tipo | Canales recomendados | Frecuencia | Nivel de incidencia | Indicadores |
|---|---|---|---|---|
| Ciudadanía | Encuestas, cabildos abiertos, portales digitales, mesas comunitarias | Permanente, hitos trimestrales | Consultiva / propositiva | Tasa de participación, diversidad, satisfacción |
| Organizaciones civiles | Convenios, mesas técnicas, foros | Mensual y bimestral | Decisional compartida | Convenios activos, cumplimiento, cobertura |
| Veedurías | Oficios, rendición de cuentas, acceso a información (Ley 1712) | Bimestral y por hito | Control / vigilancia | Peticiones en término, hallazgos atendidos |
| Concejos | Proyectos de acuerdo, control político, audiencias de presupuesto | Semanal en sesiones | Normativa / decisional | Iniciativas aprobadas, tiempo de respuesta |
| Servidores públicos | Reuniones de despacho, comités operativos | Semanal y mensual | Ejecutiva | Cumplimiento de metas, clima |
| Empresas | Juntas sectoriales, compra pública, APP | Trimestral | Propositiva / ejecutiva | Inversión social, contratación transparente |
| Medios | Ruedas de prensa, boletines, datos abiertos | Permanente, agenda mensual | Agenda / rendición de cuentas | Cobertura, exactitud, alcance |
| Universidades | Convenios marco, semilleros, consultorías | Semestral y continua | Técnica / propositiva | Estudios, estudiantes vinculados |
| Entidades de control | Reportes oficiales, visitas, requerimientos | Según calendario de control | Control / correctiva | Requerimientos respondidos, hallazgos superados |
| Cooperación internacional | Comités, agendas país, cartas de intención | Semestral | Financiera / técnica | Recursos movilizados, alineación ODS |
| Gobiernos locales | Comités conjuntos, mesas territoriales | Mensual | Decisional compartida | Proyectos articulados, metas del plan |
| Gobiernos departamentales | Consejos de política, convenios | Bimestral | Normativa / financiera | Convenios, cofinanciación |
| Entidades públicas | Correo institucional, datos abiertos, ventanilla única | Según calendario sectorial | Informativa / técnica | Datos actualizados, solicitudes atendidas |

El texto completo de cada tipo se consulta en la sección **Protocolo** de la plataforma.

### A.3 Ajustes según la valoración del actor

| Condición | Ajuste |
|---|---|
| Actor sin valoración | Prioridad «SIN VALORAR»: se aplica el protocolo general, sin ajustes |
| Riesgo de conflicto ≥ 70 | Prioridad **CRÍTICA**; frecuencia «inmediata y semanal mientras persista el riesgo»; comunicación directa y mediación |
| Riesgo de conflicto de 40 a 69 | Prioridad **MEDIA**; seguimiento cercano y canales de desescalamiento |
| Riesgo de conflicto < 40 | Prioridad **NORMAL** |
| Posición ≤ 30 | Priorizar espacios de diálogo y construcción de confianza |
| Posición ≥ 70 | Explorar co-ejecución y posicionamiento conjunto |
| Índice de priorización ≥ 75 | Asignar un responsable de relacionamiento dedicado |

### A.4 Estilo de liderazgo para el relacionamiento

El protocolo incluye la **expresión de liderazgo participativo** sugerida por el modelo:
delegación, decisión conjunta, consulta o autocracia. Sale de la relevancia y de la frecuencia de
intentos de influencia del actor (ver `GOVSTAKE_MITCHELL.md`). Es una **recomendación**: el líder
puede cambiarla, y el cambio queda registrado.

---

## Parte B · Índice de calidad del relacionamiento institucional

### B.1 Fórmula

```
Índice = 0,30·Poder + 0,20·Legitimidad + 0,25·Interés + 0,25·Historial de participación
         − 0,20·Riesgo de conflicto − 0,15·(100 − Posición)
```

El resultado se acota entre 0 y 100. Todas las variables van de 0 a 100.

- **Suman** las condiciones que hacen valiosa y viable la relación: capacidad de influir,
  reconocimiento, interés y experiencia previa de participación.
- **Restan** las que la deterioran: el riesgo de conflicto y la distancia frente a una posición
  de apoyo total.

### B.2 Ejemplo

| Variable | Valor | Aporte |
|---|---|---|
| Poder | 80 | +24,0 |
| Legitimidad | 70 | +14,0 |
| Interés | 60 | +15,0 |
| Historial | 40 | +10,0 |
| Riesgo de conflicto | 50 | −10,0 |
| Posición | 55 | −6,75 (0,15 × 45) |
| **Índice** | | **46,25** |

### B.3 Lectura

La plataforma usa hoy solo el corte de 40, en el reporte ejecutivo. Los otros dos rangos son una
lectura orientativa que debe confirmarse con el caso piloto.

| Rango | Lectura | Acción sugerida |
|---|---|---|
| < 40 | Relación débil | El reporte ejecutivo la lista entre los actores con «baja relación»: revisar canales, riesgo y posición |
| 40 a 69 | Relación en construcción | Sostener la frecuencia del protocolo y cumplir los compromisos |
| ≥ 70 | Relación sólida | Consolidar alianzas y co-ejecución |

### B.4 Índice de priorización (complementario)

```
Priorización = (Poder + Legitimidad + Influencia + Interés) ÷ 4
```

Alta ≥ 75 · media ≥ 50 · baja ≥ 25 · por debajo, monitoreo. Responde a **a quién atender
primero**. El índice de relacionamiento responde a **qué tan sana está la relación**.

### B.5 Limitaciones

- Los pesos se fijaron por criterio experto, alineados con el modelo de la tesis. Todavía **no**
  se han calibrado con datos de campo: el caso piloto es la primera fuente para ajustarlos.
- El índice depende de una valoración **subjetiva** del administrador. Para contrastarla está el
  cuestionario «Evaluar actores», que promedia la percepción de varias personas.
- Dependencia, capacidad de movilización y canales no entran en el índice (ver la matriz de
  variables, sección 4).
