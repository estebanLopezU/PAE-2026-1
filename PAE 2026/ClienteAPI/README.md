# Cliente API PAE 2026

Cliente simple, en Python, para consumir **en solo lectura** las APIs del proyecto:

| API | Base URL |
|---|---|
| `xroad` — Interoperabilidad X-Road | `https://xroad-api.onrender.com/api/v1` |
| `govstake` — GOVStake 360 | `https://govstake-api.onrender.com/api/v1` |

No requiere instalar dependencias: solo Python 3.8 o superior.

## 1. Credenciales

El administrador entrega el usuario `viewer` y la contraseña por un canal privado. Defínelos como variables de entorno (no los escribas en el código):

```powershell
# PowerShell
$env:PAE_API_EMAIL = "companero@dominio.com"
$env:PAE_API_PASSWORD = "CONTRASENA_ENTREGADA"
```

```bash
# Bash
export PAE_API_EMAIL="companero@dominio.com"
export PAE_API_PASSWORD="CONTRASENA_ENTREGADA"
```

## 2. Uso desde la terminal

```bash
python cliente_api.py xroad entities --limit 5
python cliente_api.py xroad kpis
python cliente_api.py govstake actors --limit 10
python cliente_api.py govstake dashboard

# Cualquier otra ruta GET
python cliente_api.py govstake GET /reportes
```

Atajos disponibles:

- **xroad:** `entities`, `services`, `sectors`, `kpis`, `maturity-levels`, `assessments`, `graph`
- **govstake:** `actors`, `dashboard`, `matriz`, `compromisos`, `alertas`, `relacionamientos`

La respuesta se imprime como JSON, así que se puede guardar en un archivo:

```bash
python cliente_api.py xroad entities --limit 100 > entidades.json
```

## 3. Uso desde tu propio código

```python
import os
from cliente_api import ClientePAE

api = ClientePAE(
    "https://xroad-api.onrender.com/api/v1",
    os.environ["PAE_API_EMAIL"],
    os.environ["PAE_API_PASSWORD"],
)
api.login()
entidades = api.get("/entities/", {"skip": 0, "limit": 10})
print(entidades)
```

El cliente renueva el token por su cuenta cuando expira (dura 2 horas).

## 4. Notas

- El plan gratuito de Render duerme los servicios: **el primer request puede tardar ~50 s**.
- El usuario `viewer` solo puede leer; las operaciones de escritura responden `403`.
- Hay límite de peticiones por minuto; si recibes `429`, espera un momento.
- Para apuntar a un backend local: `--base-url http://localhost:8000/api/v1`.
- Documentación interactiva (Swagger): `https://xroad-api.onrender.com/api/docs` y `https://govstake-api.onrender.com/api/docs`.
