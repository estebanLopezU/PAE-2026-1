# Plan de tratamiento de datos y protocolo ético — GOVStake 360

**Para qué sirve:** cubre lo que pide el documento del PAE en «Consideraciones éticas» (uso
responsable de la información, protección de datos personales, consentimiento, permisos de uso
de la información y supervisión docente). Aplica a la plataforma desplegada y al caso piloto.

**Marco legal:**
- Ley 1581 de 2012 (protección de datos personales) y Decreto 1377 de 2013.
- Ley 1712 de 2014 (transparencia y acceso a la información pública).

---

## 1. Qué datos trata la plataforma

| Conjunto | Qué contiene | ¿Personal? | Quién lo ve |
|---|---|---|---|
| **Actores** | Entidades, organizaciones y grupos: nombre institucional, tipo, ubicación, NIT, valoración y bitácora | Mayormente institucional. Un actor «persona natural» o una nota de bitácora pueden contener datos personales | Usuarios con sesión; edita solo el administrador |
| **Cuentas** | Correo, nombre y rol; la contraseña se guarda cifrada con bcrypt | Sí | Administrador |
| **Registro de accesos** | Correo, acción (ingreso, ingreso fallido, bloqueo, cambios), detalle, IP y fecha | Sí | Administrador |
| **Cuestionario «Evaluar actores»** | Nombre, correo, NIT, sexo, cargo, organización, rango de edad, estudios y cargos. También la evaluación de cada actor y los estilos de liderazgo | Sí | Datos personales: solo el administrador. Resultados: anónimos y agregados; los datos demográficos se muestran solo con 3 encuestas o más |
| **Validación de la plataforma** | Correo de la cuenta, perfil, 18 respuestas de 1 a 5 y un comentario opcional | Mínimo (no pide el nombre) | Resultados agregados para todos; el desglose por perfil, solo con 3 respuestas o más; los comentarios, solo el administrador |
| **Evaluación ciudadana pública** | Calificación de 1 a 5, aspecto y comentario sobre un actor; sin datos de quien califica | No | Agregada |

## 2. Principios y cómo los cumple la plataforma

| Principio (Ley 1581) | Cómo se cumple |
|---|---|
| **Finalidad** | Los datos solo se usan para gestionar el relacionamiento institucional y validar el prototipo en el marco académico del PAE |
| **Libertad (consentimiento)** | El cuestionario de evaluación y la validación **no se guardan** sin la casilla de autorización marcada (el servidor responde 422) |
| **Minimización** | La validación no pide el nombre. La evaluación ciudadana no pide ningún dato de quien califica |
| **Acceso restringido** | Inicio de sesión con JWT. Hay dos roles: el usuario solo ve y descarga; el administrador edita. Las únicas escrituras del usuario son sus propias respuestas a los cuestionarios |
| **Seguridad** | Contraseñas cifradas con bcrypt, bloqueo tras intentos fallidos, límite de peticiones, registro de accesos y conexión HTTPS en producción (ver `SECURITY_HARDENING.md`) |
| **Anonimización de resultados** | Los resultados se publican agregados. Cualquier desglose que pueda identificar a alguien (demografía, perfiles) aparece solo desde 3 respuestas |
| **Derechos del titular** | Cada persona ve y edita sus respuestas. Desde esta versión, también **las borra**: `DELETE /encuestas/{id}` y `DELETE /validacion/mia`. El administrador puede borrar una encuesta cuando el titular lo pida |
| **Supervisión humana** | Las alertas, los índices y la expresión de liderazgo son **recomendaciones**. Toda decisión sobre un actor la toma una persona, y los cambios quedan registrados |

## 3. Inteligencia artificial

- El asistente AgentGD y el análisis con IA envían **datos de actores** (institucionales) a un
  proveedor externo de modelos de lenguaje, a través de OpenRouter.
- **No envían** datos de los cuestionarios ni de las cuentas.
- Si no hay clave configurada, la plataforma funciona sin IA.
- **Regla de uso:** no escribir datos personales sensibles en las notas de bitácora ni en las
  preguntas al asistente.

## 4. Protocolo del caso piloto

1. **Aval:** antes de invitar a participantes, el docente asesor revisa y aprueba este plan, el
   cuestionario de validación y la lista de actores del piloto.
2. **Invitación:** se informa la finalidad académica, que la participación es voluntaria y que
   se puede retirar en cualquier momento borrando las respuestas.
3. **Cuentas:** cada participante recibe una cuenta con rol **usuario**. Nadie recibe la cuenta
   de administrador.
4. **Datos de actores:** en el piloto solo se registran entidades y organizaciones. Las personas
   naturales se registran por su **cargo**, no por su nombre, salvo que tengan autorización.
5. **Respuestas:** se usan solo en forma agregada en el informe. Las citas de comentarios se
   transcriben sin datos que identifiquen a su autor.
6. **Conservación:** al cierre del PAE, las respuestas del piloto se exportan agregadas para el
   informe. Las respuestas individuales se borran o se anonimizan en un plazo máximo de 6 meses,
   salvo que el docente asesor autorice conservarlas para investigación.
7. **Incidentes:** ante un acceso indebido, se cambian las credenciales, se revisa el registro de
   accesos y se informa al docente asesor en un plazo de 48 horas.

## 5. Responsables

| Rol | Responsabilidad |
|---|---|
| Estudiante (practicante) | Administrar la plataforma, aplicar este plan y atender las solicitudes de los titulares |
| Docente asesor | Supervisar, avalar el piloto y autorizar cualquier uso distinto del previsto |
| Participantes | Usar su cuenta de forma personal y no registrar datos de terceros sin autorización |

## 6. Pendientes

- Redactar el **aviso de privacidad** visible para los participantes externos. Hoy la
  autorización está en la casilla de cada cuestionario.
- Automatizar el borrado o la anonimización del punto 4.6. Hoy es un procedimiento manual del
  administrador.
