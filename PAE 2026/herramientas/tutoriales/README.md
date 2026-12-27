# Grabador de video tutoriales

Genera los videos narrados de cada sección de GOVStake 360 y de Interoperabilidad X-Road
(los que se ven con el botón «Ver video tutorial» de la guía de cada página).
La documentación completa está en `informacion/TUTORIALES_EN_VIDEO.md`.

## Qué hace

- `grabador.py`: abre la plataforma en Chromium (Playwright), graba la pantalla a 1280 × 720 y,
  en cada paso del guion, narra el texto con la voz neuronal colombiana `es-CO-SalomeNeural`
  (edge-tts), lo muestra como subtítulo, mueve un cursor visible y resalta en naranja lo que
  se está explicando. Al final mezcla las voces con el video (ffmpeg) en un MP4 liviano.
- `gs_tutoriales.py` y `xr_tutoriales.py`: los guiones de cada video. Cada uno tiene dos partes:
  la primera enseña a usar la sección, y la **«Parte 2 · A fondo»** responde preguntas como «¿de dónde
  salen las alertas?» o «¿quién las califica?». Cada pregunta se muestra en una pizarra con la regla o la
  fórmula (`T.pizarra`) y el grabador anota en qué segundo empieza y termina su respuesta.
- `exportar_preguntas.py`: con esos tiempos genera `public/tutoriales/preguntas.json`, que alimenta el
  botón «¿Preguntas?» de cada plataforma (cada respuesta reproduce solo su tramo del video).
- `auditar.py`: auditoría de cada video (duración, pista de video y de audio, volumen y una hoja
  con un cuadro por paso narrado para revisarla a ojo). Además, cada paso del guion exige que
  ciertos textos estén en pantalla (`ver=[...]`): si falta alguno, queda en el informe.
- `preparar_govstake.py` y `limpiar_gs.py`: cargan los datos de ejemplo de la copia local de
  GOVStake (actores de Tunja y Boyacá, entidades sincronizadas, compromisos e interacciones).

## Cómo se regeneran

Se graba **siempre contra una copia local** con datos de ejemplo, nunca contra producción.

```bash
python -m venv .venv && .venv/Scripts/pip install -r requirements.txt
.venv/Scripts/python -m playwright install chromium

# 1. Backends locales con bases temporales (SQLite) y frontends de desarrollo:
#    GOVStake: API en :8002 y web en :3002 · Interoperabilidad: API en :8000 y web en :5173
#    Interoperabilidad se siembra con BackendInteroperabilidad/scripts/seed_data.py y seed_relationships.py
# 2. Datos de ejemplo de GOVStake:
.venv/Scripts/python preparar_govstake.py "../../BackendGovstacke/.env"
.venv/Scripts/python limpiar_gs.py "../../BackendGovstacke/.env"   # tras cada reinicio del backend
# 3. Grabar (todos, o solo los nombrados) y auditar:
.venv/Scripts/python gs_tutoriales.py salida "../../BackendGovstacke/.env" [matriz actores ...]
.venv/Scripts/python xr_tutoriales.py salida [dashboard entidades ...]
.venv/Scripts/python auditar.py salida govstake-matriz interop-mapa
# 4. Copiar los MP4 a FrontendGovstacke/public/tutoriales y FrontendInteroperabilidad/public/tutoriales
#    y generar las preguntas con sus tiempos (siempre después de grabar):
.venv/Scripts/python exportar_preguntas.py govstake ../../FrontendGovstacke/public/tutoriales/preguntas.json
.venv/Scripts/python exportar_preguntas.py interop ../../FrontendInteroperabilidad/public/tutoriales/preguntas.json
# 5. Registrar la huella de los videos regrabados (así deja de salir el aviso de desactualizado):
python huellas.py registrar interop-dashboard govstake-alertas
```

### ¿Qué video hay que regrabar?

`huellas.py` sabe qué pantalla (página del frontend) y qué reglas (módulos del backend) explica
cada video, y guarda en `huellas.json` cómo estaban esos archivos cuando se grabó. Con cada push,
el workflow «Pruebas» de GitHub ejecuta `python huellas.py revisar` y muestra una advertencia por
cada video cuyos archivos cambiaron. También se puede correr a mano antes de subir cambios.
Si el cambio no se nota en el video (por ejemplo, un arreglo interno), basta con registrar la
huella sin regrabar.

No edites archivos de los frontends mientras se graba: el servidor de desarrollo recarga la
página y el video queda con un salto.
