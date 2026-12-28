# Protocolos de seguridad y ciberseguridad

**Plataformas:** Interoperabilidad X-Road, GOVStake 360 y Portal de Entrada
**Fecha:** 27 de diciembre de 2026
**Alcance de la prueba:** código y dependencias, Docker local (ataques simulados) y producción (solo pruebas que no cambian datos ni inician sesión).

Este documento tiene dos partes: el **resultado de la prueba de seguridad** (§1–§3) y los **protocolos** que hay que seguir para mantener las plataformas protegidas (§4–§11). Complementa a `SECURITY_HARDENING.md`, que describe la arquitectura.

---

## 1. Resumen de la prueba

| Frente | Qué se probó | Resultado |
|---|---|---|
| Código y dependencias | Secretos en el repositorio y en el historial, librerías con vulnerabilidades conocidas (npm audit, pip-audit) | Sin secretos. **Librerías vulnerables encontradas y actualizadas** |
| Docker local | Acceso sin sesión a las 184 operaciones de las dos API, tokens falsificados, vencidos y «alg none», rol usuario intentando modificar, inyección SQL, CORS, cabeceras, errores; en la segunda ronda, SSRF, IDOR, enumeración de usuarios, inyección de fórmulas y en el asistente de IA | **3 fallas altas y 7 medias o bajas encontradas y corregidas** (§2 y §2b) |
| Producción | Cabeceras, HTTPS y TLS, CORS, archivos expuestos, secretos en el JavaScript, mapas de código, API sin sesión, datos personales en la API pública | Bien protegida. **Faltaban cabeceras en los 3 frontends**: agregadas |

Lo que resistió desde el principio: firma de token falsificada, token vencido, token «alg none», inyección SQL en los buscadores, CORS desde un sitio ajeno, recorrido de rutas (`../../.env`), archivos `.env` y `.git` (no expuestos), TLS 1.0 y 1.1 (rechazados; solo TLS 1.3), límite de peticiones por minuto (se activó solo durante la prueba), bloqueo de cuenta tras 5 intentos fallidos durante 15 minutos, y la API pública sin correos ni teléfonos.

## 2. Hallazgos y correcciones

| # | Gravedad | Hallazgo | Dónde | Corrección |
|---|---|---|---|---|
| 1 | **Alta** | El **token de renovación** (dura 7 días) se aceptaba como token de acceso. Quien lo robara tenía acceso una semana en vez de 2 horas | Los dos backends | `get_current_user` exige `type = access`. Pruebas `tests/test_tokens.py` |
| 2 | **Alta** | **Librerías con vulnerabilidades conocidas**: FastAPI 0.104 / Starlette 0.27 (14 avisos, incluidos bloqueos del servidor con peticiones armadas), python-multipart 0.0.6 (16 avisos, cargas de archivos que tumban el servidor), Jinja2, python-dotenv, scikit-learn; en el frontend axios y es-toolkit (GOVStake) e i18next (Interoperabilidad) | `requirements.txt`, `package.json` | Actualizadas: FastAPI 0.169.1, Starlette 1.11, python-multipart 0.0.37, Jinja2 3.1.6, python-dotenv 1.2.5, scikit-learn 1.5.2, pydantic 2.14, httpx 0.28; `npm audit fix` e i18next 26. `npm audit` y `pip-audit` quedan sin avisos corregibles |
| 3 | Media | El Docker publicaba la **base de datos de Interoperabilidad en toda la red** (puerto 5432 en 0.0.0.0) con la contraseña `postgres` | `docker-compose.override.yml` | Solo desde el propio equipo: `127.0.0.1:5433` (el 5432 lo ocupa un PostgreSQL instalado en Windows, que escucha en toda la red: conviene revisarlo) |
| 4 | Media | **Abuso de costo**: cualquier usuario podía forzar `regenerar=true` en la «voz» de la IA y gastar créditos del modelo de lenguaje sin límite | `POST /ai/entidad/{id}/voz` | Solo el administrador puede regenerar |
| 5 | Media | Los **3 frontends en producción** no enviaban cabeceras de protección: se podían incrustar en otra página para engañar (clickjacking) | `vercel.json` | `X-Frame-Options: DENY`, CSP `frame-ancestors 'none'`, `nosniff`, `Referrer-Policy`, `Permissions-Policy` (cámara, micrófono, ubicación bloqueados), `COOP` |
| 6 | Media | En Docker, la página principal de GOVStake salía **sin ninguna cabecera de seguridad** (en nginx, un `add_header` dentro de una `location` anula los del servidor) | `nginx.conf` | Cabeceras en `nginx-seguridad.conf`, incluido en el servidor y en cada `location` |
| 7 | Baja | La documentación interactiva de las API (`/api/docs`, `/openapi.json`) es pública en producción: muestra el mapa de rutas | Los dos backends | Se dejó encendida porque los documentos del PAE la enlazan; se puede apagar con `API_DOCS_PUBLICAS=false` en Render. Todas las rutas siguen exigiendo token |

### 2b. Segunda ronda: ataque como lo haría un atacante

Después de las correcciones se volvió a atacar, buscando lo que suele fallar en sistemas reales. Los ataques que cambian datos o cargan el servidor se hicieron en Docker (mismo código que producción); en producción, solo reconocimiento sin sesión.

| # | Gravedad | Ataque | Resultado | Corrección |
|---|---|---|---|---|
| 8 | **Alta** | **SSRF** (falsificación de peticiones del servidor): el analizador de APIs (`POST /interop/api-analysis/analyze`) visitaba cualquier dirección que escribiera un usuario con rol básico | **Vulnerable**: el servidor consultó sus propios servicios internos (`127.0.0.1:8000`, 9 rutas descubiertas) y permitía saber qué puertos internos estaban abiertos. En Render podía apuntar a la red del proveedor | Solo direcciones públicas en puertos web (80, 443, 8080, 8443); se revisa cada salto, también las redirecciones. Bloquea también trucos como `0x7f000001` o dominios que apuntan a `127.0.0.1` |
| 9 | Media | **Filtración de errores internos**: 27 respuestas de error devolvían el texto de la excepción (rutas, librerías, consultas) | Vulnerable | Mensaje general al usuario; el detalle queda solo en el registro del servidor |
| 10 | Media | **Enumeración de usuarios por tiempo**: el login con un correo que existe tardaba ~250 ms más | Vulnerable | Con un correo inexistente también se verifica un hash: tardan lo mismo |
| 11 | Media | **Límite de peticiones detrás del proxy**: en Render todas las peticiones llegan desde el proxy, así que todos los visitantes podían compartir un contador y uno solo bloquear a todos | Probable (no se probó en producción para no bloquear a usuarios reales) | En Render se usa la IP real que pone Cloudflare (`CF-Connecting-IP`); fuera de Render no se confía en cabeceras. La tabla de contadores ya no crece sin límite |
| 12 | Baja | **Inyección de fórmulas** en los Excel y CSV de Interoperabilidad (un texto que empiece con `=` se abría como fórmula) | Posible (hoy solo el administrador escribe esos textos) | Cada celda que empiece con `=`, `+`, `-` o `@` se guarda como texto |
| 13 | Media | **Caída con datos mal formados**: `/auth/refresh` con un token mal formado respondía error 500 en producción (ambas plataformas); en Interoperabilidad, un «no encontrado» dentro de los servicios X-Road también terminaba en 500 | Vulnerable (encontrado en producción sin iniciar sesión) | Responde 401 y 404 como corresponde |

Después se hizo un **fuzzing** (enviar datos malformados a todas las rutas: caracteres nulos, recorridos de carpetas, números gigantes, cuerpos de 20 000 caracteres, tipos equivocados): 282 peticiones a Interoperabilidad y 229 a GOVStake, **sin ningún error 500**.

Ataques que **no** funcionaron en la segunda ronda:
- Leer o borrar la encuesta de otra persona cambiando el número (IDOR): responde 403.
- Asignarse como dueño de una encuesta ajena: el dueño sale del token.
- Inyectar instrucciones de «sistema» en el historial del asistente de IA: solo se aceptan turnos de usuario y asistente.
- Sacar correos o teléfonos con el asistente: sus herramientas solo leen datos públicos.
- XSS: ninguna página inserta HTML sin escapar.
- Pedir listas enormes: el máximo es 200 por página.
- Mensajes distintos en el login según exista o no el correo: siempre «Credenciales inválidas».

### 2c. Marco normativo

Las dos plataformas muestran el marco normativo que aplican (norma, qué exige y cómo se cumple): Interoperabilidad en «Auditoría de seguridad» y en el informe PDF; GOVStake 360 en «Fundamentos» y en el Informe ejecutivo; el Portal lo resume en su pie. Normas: Ley 1581 de 2012 y Decreto 1377 de 2013 (datos personales), Ley 1712 de 2014 y Resolución 1519 de 2020 (transparencia), Decreto 620 de 2020 (Servicios Ciudadanos Digitales), Decreto 767 de 2022 y Decreto 1078 de 2015 (Gobierno Digital), Resolución 500 de 2021 y MSPI (seguridad digital), CONPES 3995 de 2020 (confianza y seguridad digital), Ley 1273 de 2009 (delitos informáticos), Ley 1755 de 2015 (derecho de petición), Ley 1757 de 2015 (participación) y Ley 850 de 2003 (veedurías).

**Corrección (27 dic. 2026):** el generador de derechos de petición citaba normas equivocadas: la «Ley 1751 de 2015» como ley del derecho de petición (es la ley estatutaria de salud; la correcta es la **Ley 1755 de 2015**), la Ley 1150 de 2007 (contratación, no aplica), el Decreto 1008 de 2018 (derogado por el Decreto 767 de 2022) y el CONPES 3920 con un nombre que no era el suyo. Ahora cita la Ley 1712 de 2014, la Ley 1755 de 2015, el Decreto 620 de 2020, el Decreto 767 de 2022 y el CONPES 3975 de 2019.

### 2d. Interoperabilidad como portal de datos abiertos (27 dic. 2026)

Por indicación del profesor, el rol usuario de Interoperabilidad ya no inicia sesión: el botón «Usuario» (o cualquier enlace directo a una página) entra como **visitante**. Controles para abrirlo sin riesgo:

| Riesgo de abrirlo | Control |
|---|---|
| Que cualquiera modifique datos | El visitante tiene el rol `publico`: todas las escrituras siguen exigiendo administrador (403) |
| Exponer datos personales (Ley 1581) | Correos, teléfonos y nombres de responsables solo los ve el administrador; el visitante tampoco ve el registro de accesos |
| Agotar la IA gratuita | Cada visitante tiene su propio límite de preguntas, calculado con un resumen de su IP (la IP no se guarda), además del límite general por IP |
| Usar el servidor para golpear otros sitios | El analizador solo visita direcciones públicas (protección SSRF) y el análisis por lotes admite hasta 20 entidades a la vez para no administradores |
| Volver a cerrarlo | Variable `ACCESO_PUBLICO=false` en el backend |

La entrada del visitante dura 2 horas y se renueva sola, sin token de renovación. El PDF que genera un visitante sale clasificado como «información pública».

## 3. Riesgos aceptados (sin corrección por ahora)

| Riesgo | Por qué se acepta | Mitigación |
|---|---|---|
| `python-jose` y `ecdsa` tienen avisos sin versión corregida | Afectan firmas ECDSA; las plataformas firman con HS256 | Migrar a `PyJWT` en una próxima versión |
| Un token de acceso robado sirve hasta que vence (2 horas), aunque se desactive al usuario | Los tokens no se consultan contra la base en cada petición | Vida corta del token; ver protocolo de incidentes (§9) |
| Tras 5 intentos fallidos la cuenta responde «bloqueada» (423), lo que confirma que existe, y un atacante puede bloquear una cuenta 15 minutos a propósito | El bloqueo protege contra la fuerza bruta, que es más grave | Límite de peticiones por IP; vigilar la auditoría de accesos |
| No hay doble factor (MFA) para administradores | Fuera del alcance del prototipo | Contraseñas largas y bloqueo por intentos (§5) |
| La CSP del Docker permite `'unsafe-inline'` y `'unsafe-eval'` en scripts | Lo exigen las librerías de mapas y 3D | El resto de la CSP es restrictiva (`frame-ancestors`, `object-src`, `base-uri`) |
| Render y Neon gestionan la red, los respaldos y el cifrado en reposo | Servicios administrados | Revisar su configuración en cada semestre |

---

## 4. Protocolo de gestión de secretos

1. Los secretos (`JWT_SECRET_KEY`, `ADMIN_PASSWORD`, `DATABASE_URL`, `OPENROUTER_API_KEY`, credenciales de correo) **solo** viven en los `.env` locales (ignorados por git) y en las variables de entorno de Render y Vercel. Nunca en el código, en los documentos ni en los videos.
2. `JWT_SECRET_KEY`: mínimo 32 caracteres aleatorios (`python -c "import secrets;print(secrets.token_urlsafe(48))"`), distinto en cada plataforma y en cada entorno.
3. **Rotación**: cada semestre, al terminar el piloto, si una persona deja el proyecto, o ante cualquier sospecha. Rotar el JWT cierra todas las sesiones.
4. Las variables con prefijo `VITE_` terminan en el navegador: nunca poner un secreto en ellas.
5. Antes de cada commit: no agregar `.env`, `desktop.ini` ni archivos de credenciales.

## 5. Protocolo de cuentas y accesos

1. **Mínimo privilegio**: el rol usuario solo consulta y descarga; el administrador edita. Excepciones: el cuestionario de actores y la validación de la plataforma, cada persona sobre sus propias respuestas.
2. Las cuentas de demostración de `DEPLOY.md` no se usan con datos reales.
3. La cuenta de administrador no se comparte con evaluadores; si hace falta mostrar funciones de administrador, se hace en una sesión acompañada.
4. Contraseñas: mínimo 12 caracteres. Tras 5 intentos fallidos la cuenta se bloquea 15 minutos.
5. Al terminar el PAE: desactivar las cuentas de demostración y rotar la contraseña del administrador.

## 6. Protocolo de actualizaciones (dependencias y versiones)

1. **Dependabot** (`.github/dependabot.yml`) revisa cada lunes las librerías de los dos backends, los tres frontends, las imágenes Docker y las acciones de GitHub, y abre una solicitud por cada actualización. Las de seguridad las abre en cuanto se publica el aviso.
2. Para aceptar una actualización: esperar a que las pruebas automáticas de la solicitud salgan en verde y pulsar **Merge**. Vercel y Render publican la nueva versión solos.
3. Las actualizaciones **mayores** (por ejemplo, FastAPI 0.x → 1.x) se revisan con más cuidado: leer las notas de la versión y probar en Docker antes de aceptar.
4. Cada mes, ejecutar `npm audit --omit=dev` en los frontends y `pip-audit` sobre las imágenes de los backends (ver §10).
5. **Aviso dentro de las plataformas**: cuando se publica una versión nueva, quien tenga la página abierta ve «Hay una versión nueva de la plataforma» con el botón **Actualizar ahora** (revisa cada 5 minutos y al volver a la pestaña). Así nadie se queda con una versión vieja con fallas ya corregidas.

## 7. Protocolo de despliegue seguro

1. Todo cambio pasa por las pruebas automáticas (`pruebas.yml`) antes de llegar a `main`.
2. Nunca desplegar con `DEBUG=true` en producción (la auditoría de seguridad de la plataforma lo marca como falla).
3. Después de cada despliegue: abrir las dos plataformas, comprobar que la lista de entidades y el dashboard cargan, y revisar `monitoreo.yml`.
4. Nunca probar en producción con datos de prueba ni ataques: las pruebas de ataque se hacen en Docker local.
5. La base de datos local solo escucha en `127.0.0.1`.

## 8. Protocolo de datos personales (Ley 1581 de 2012)

1. Se aplica `PLAN_TRATAMIENTO_DATOS.md`: finalidad académica, minimización, consentimiento, anonimización y supervisión humana.
2. La API pública no entrega correos, teléfonos ni nombres de personas (verificado en la prueba).
3. Los resultados de los cuestionarios se muestran agregados y anónimos al rol usuario.
4. Las respuestas a los derechos de petición de la AND y del MinTIC se guardan fuera del repositorio si traen datos de contacto de personas.

## 9. Protocolo de respuesta a incidentes

| Paso | Qué hacer | Plazo |
|---|---|---|
| 1. Detectar | Aviso de Dependabot, alerta de `monitoreo.yml`, comportamiento extraño, accesos raros en Auditoría de seguridad | — |
| 2. Contener | Si hay credenciales expuestas: **rotar** `JWT_SECRET_KEY` (cierra todas las sesiones) y la contraseña afectada en Render. Si una cuenta está comprometida: desactivarla | Mismo día |
| 3. Evaluar | Revisar el registro de auditoría (quién, qué, cuándo) y los logs de Render | 24 horas |
| 4. Corregir | Arreglar la causa, agregar una prueba que lo detecte, desplegar | Según gravedad: alta 48 h, media 1 semana |
| 5. Informar | Al profesor responsable; si hay datos personales comprometidos, a los titulares y, si aplica, a la SIC (Ley 1581) | 72 horas |
| 6. Aprender | Anotar el incidente y la corrección en este documento | Al cerrar |

## 10. Protocolo de pruebas de seguridad periódicas

| Frecuencia | Prueba | Cómo |
|---|---|---|
| Cada cambio | Pruebas automáticas, incluidas las de roles y tokens | `pytest` y `vitest` en GitHub Actions |
| Semanal | Dependencias | Dependabot |
| Mensual | Auditoría de librerías | `npm audit --omit=dev`; `pip-audit -r <(docker exec <backend> pip freeze) --no-deps --disable-pip` |
| Mensual | Cabeceras y TLS de producción | Revisión pasiva (sin iniciar sesión): cabeceras de los frontends y las API, TLS, CORS, `/api/docs` |
| Semestral | Prueba completa | Repetir esta prueba en Docker local: acceso sin sesión, tokens manipulados, rol usuario intentando modificar, inyección SQL, CORS, errores |

Reglas de toda prueba: los ataques solo en Docker local; en producción, solo pruebas pasivas; no usar datos reales ni credenciales reales de producción.

## 11. Protocolo de respaldo y continuidad

1. Neon guarda la base de producción con recuperación a un punto en el tiempo; comprobar cada semestre que se puede restaurar.
2. Antes de cargar los datos de la AND o del MinTIC, exportar la base de producción.
3. El código está en GitHub; los videos van por Git LFS.
4. Si Render no responde, las plataformas muestran el error y nada se pierde: los datos están en Neon.

---

## Archivos de esta revisión

- Prueba en Docker: script de ataques simulados (no forma parte del repositorio; se describe en §10).
- Correcciones: `app/security.py` (ambos backends), `app/api/v1/endpoints/ai_analysis.py`, `app/main.py` y `app/config.py` (`API_DOCS_PUBLICAS`), `requirements.txt`, `package.json`, `vercel.json` (3 frontends), `nginx.conf` y `nginx-seguridad.conf`, `docker-compose.override.yml`.
- Actualizaciones: `.github/dependabot.yml`, `version.vite.js` y `AvisoActualizacion.jsx` (3 frontends).
- Segunda ronda: `services/api_analyzer.py` (SSRF), `endpoints/interoperability.py` y `ai_analysis.py` (errores), `endpoints/reports.py` (fórmulas), `security.py` (tiempos del login), `main.py` (IP real).
- Pruebas nuevas: `tests/test_tokens.py` (ambos backends; en Interoperabilidad también SSRF, fórmulas, tiempos del login e IP real), `src/test/avisoActualizacion.test.jsx` (2 frontends).
