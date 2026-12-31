# Manual de usuario — GOVStake 360

**Dirección:** https://pae-govstake.vercel.app

**Ayuda dentro de la plataforma:** cada sección abre con la guía «¿Cómo funciona?», tiene un video
narrado y el botón «¿Preguntas?». El asistente AgentGD (burbuja flotante) responde con los datos
en vivo.

---

## 1. Ingreso y roles

El acceso funciona igual que en Interoperabilidad (cambio del 30 de diciembre de 2026):

1. **Usuario:** entra libremente, sin correo ni contraseña. Consulta todo y descarga los PDF.
   Quien abre un enlace directo a una sección también entra así.
2. **Administrador:** entra con correo y contraseña. Tras 5 intentos fallidos la cuenta se
   bloquea un tiempo.
3. **Quien tiene cuenta:** usa el enlace «¿Tienes cuenta para responder el cuestionario?
   Inicia sesión» de la pantalla de acceso.
4. **Responder el cuestionario sin cuenta:** en «Evaluar actores», paso 1, la persona escribe su
   correo, marca «No soy un robot» (Google reCAPTCHA) y pulsa «Enviar código»; le llega un código
   de 6 dígitos que vence en 10 minutos. Al escribirlo, su correo queda verificado por 12 horas
   en esa pestaña. **Nunca se pide la contraseña del correo.**

| Rol | Puede |
|---|---|
| **Visitante** (entrada libre) | Ver todas las secciones y descargar los PDF. Con el correo verificado por código, responde, edita y borra sus encuestas de «Evaluar actores». La «Validación» sí pide cuenta |
| **Usuario con cuenta** | Lo mismo, y además escribe en dos lugares: sus encuestas de «Evaluar actores» y su «Validación de la plataforma» |
| **Administrador** | Además, crear y valorar actores, registrar compromisos e interacciones, revisar alertas y sincronizar con X-Road |

Sin cuenta se pueden abrir «¿Qué es GOVStake 360?» (`/que-es-govstake`) y «Participa»
(`/participa`), donde la ciudadanía califica un actor de forma anónima.

## 2. Orden recomendado

**Actores** → valorar → **Matriz**, **Mitchell** y **Alertas** se llenan solos → registrar
**Compromisos** y **Relacionamiento** → consultar el **Protocolo** → descargar **Reportes** →
**Evaluar actores** y **Validar la plataforma**.

## 3. Secciones

### Dashboard
- **Qué hace:** resume la gestión de todos los grupos de interés y qué atender primero.
- **Qué muestra:** indicadores (actores, valorados, índice de relacionamiento promedio, alertas),
  «Qué atender hoy», distribución por prioridad y por clasificación, compromisos e interacciones.
- **Antes:** actores valorados.
- **Roles:** el usuario ve y descarga el informe; el administrador además tiene atajos para
  registrar.

### Fundamentos
- **Qué hace:** explica la teoría: el modelo de Mitchell (poder, legitimidad y urgencia) y la
  tesis *Liderazgo y grupos de interés* (Universidad Nacional).
- **Qué trae:** la tabla de los 64 casos PLU, el simulador de ponderación y la metodología de
  cinco etapas.

### Actores
- **Qué hace:** es el registro de todos los grupos de interés y el lugar donde se valoran. Todo
  lo demás sale de aquí.
- **Cómo se usa:**
  1. El administrador crea el actor (nombre, tipo, ubicación).
  2. Con «Valorar», el administrador asigna las 12 variables de 0 a 100.
  3. Al guardar, se recalculan la matriz, Mitchell y las alertas, y queda una entrada en el
     historial del actor con su posición y su riesgo.
- **Ojo:** las entidades sincronizadas desde X-Road llegan «sin valoración del líder». No entran
  en los cálculos hasta que alguien las valore.

### Matriz y Mapa
- **Qué hace:** ordena a los actores por índice de priorización, que es el promedio de poder,
  legitimidad, influencia e interés: alta ≥ 75, media ≥ 50, baja ≥ 25, y por debajo, monitoreo.
- **Qué muestra:** el mapa poder × interés.
- **Cómo cambiar a alguien de nivel:** cambia su valoración en Actores.

### Mitchell
- **Qué hace:** clasifica a cada actor según sus atributos presentes: definitivo (3), expectante
  (2), latente (1) o no relevante (0).
- **Qué más muestra:** el código PLU, la relevancia y la expresión de liderazgo sugerida.
- **Administrador:** puede forzar la sincronización con X-Road, que de todos modos se hace sola
  cada 24 horas.

### Compromisos
- **Qué hace:** registra lo acordado con cada actor, con responsable, fecha límite y estado.
- **Alertas:** un compromiso abierto y vencido genera una alerta crítica.

### Relacionamiento
- **Qué hace:** es la bitácora de cada contacto: fecha, canal, asunto y resultado.

### Alertas
- **Qué hace:** avisa qué actores requieren atención.
- **Alertas por reglas sobre la valoración:**
  - Riesgo de conflicto ≥ 70: crítica.
  - Riesgo de conflicto de 50 a 69: atención.
  - Posición ≤ 30: atención.
  - Urgencia ≥ 70: atención.
  - Participación ≤ 20: informativa.
  - Poder e influencia ≥ 70: informativa.
  - Frecuencia de intentos de influencia ≥ 80: informativa.
- **Alertas por cambios entre una valoración y la siguiente:**
  - La posición baja 20 puntos o más: «Su posición empeoró». Es crítica si queda en 30 o menos.
  - La posición sube 20 puntos o más: «Su posición mejoró».
  - El riesgo de conflicto sube 20 puntos o más: «Riesgo de conflicto en aumento».
  - Cambia la clasificación de Mitchell.
- **Compromisos:** un compromiso vencido y abierto genera una alerta.
- **Administrador:** «Revisar ahora» evalúa de nuevo a todos los actores; las alertas se marcan
  como leídas una por una o con «Marcar todas».

### Protocolo
- **Qué hace:** indica cómo relacionarse con cada actor: canales, frecuencia, formato,
  indicadores y estilo de liderazgo.
- **Ajustes:** cambia según su riesgo, su posición y su prioridad. Ver
  `PROTOCOLO_E_INDICE_RELACIONAMIENTO.md`.

### Reportes
- **Qué hace:** reúne el reporte ejecutivo y el listado de actores con sus índices, listos para
  descargar en PDF.

### Evaluar actores
- **Qué hace:** es el cuestionario «Liderazgo y Grupos de Interés». Cualquier persona con cuenta,
  o con el correo verificado por código, evalúa uno o varios actores por rama. El correo del
  formulario debe ser el que se verificó.
- **Edición:** se edita pasadas 24 horas y se puede **borrar** en «Mis encuestas».
- **Más información:** ver `CUESTIONARIO_STAKEHOLDERS.md`.

### Resultados de la evaluación
- **Qué hace:** muestra el promedio de todas las encuestas por actor, con su clasificación.
- **Privacidad:** es anónimo. Los datos demográficos aparecen desde 3 encuestas. Solo el
  administrador ve los datos personales.

### Validar la plataforma
- **Qué califica:** 18 afirmaciones de 1 a 5.
  - Los cuatro criterios del PAE: utilidad, claridad, trazabilidad y valor para la toma de
    decisiones, cada uno con dos afirmaciones.
  - Las 10 afirmaciones de la escala de usabilidad SUS.
- **Resultados:** puntaje de 0 a 100 por criterio, usabilidad SUS (68 es el promedio de
  referencia) y promedio por afirmación.
- **Privacidad:** una validación por cuenta, que se puede editar o borrar. No se pide el nombre.

## 4. Preguntas frecuentes

**¿Por qué un actor aparece «sin valoración»?**
Nadie lo ha valorado todavía. La plataforma no inventa una percepción a partir de ceros.

**¿Quién decide las alertas?**
Nadie las escribe a mano: salen de las reglas aplicadas a la valoración del administrador.

**¿Puedo cambiar algo siendo usuario?**
Con cuenta, solo tus encuestas y tu validación. En la entrada libre, solo tus encuestas, después
de verificar tu correo con el código. Lo demás lo cambia el administrador.

**La primera carga tarda.**
El servidor gratuito se suspende tras 15 minutos sin uso; la primera consulta lo despierta en
menos de un minuto.

**¿Cómo borro mis respuestas?**
En «Evaluar actores» → «Mis encuestas» → «Borrar», y en «Validar la plataforma» →
«Borrar mi validación».
