# Grabador de video tutoriales

Genera los videos narrados de cada sección de GOVStake 360 y de Interoperabilidad X-Road
(los que se ven con el botón «Ver video tutorial» de la guía de cada página).
La documentación completa está en `informacion/TUTORIALES_EN_VIDEO.md`.

## Qué hace

- `grabador.py`: abre la plataforma en Chromium (Playwright), graba la pantalla a 1280 × 720 y,
  en cada paso del guion, narra el texto con la voz neuronal colombiana `es-CO-SalomeNeural`
  (edge-tts), lo muestra como subtítulo, mueve un cursor visible y resalta en naranja lo que
  se está explicando. Al final mezcla las voces con el video (ffmpeg) en un MP4 liviano.
- `gs_tutoriales.py` y `xr_tutoriales.py`: los guiones de cada video.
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
```

No edites archivos de los frontends mientras se graba: el servidor de desarrollo recarga la
página y el video queda con un salto.
