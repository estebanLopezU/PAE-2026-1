# API pública PAE 2026 — guía de consumo

Las dos APIs del proyecto tienen rutas **públicas de solo lectura**: no hace falta registrarse, ni correo, ni contraseña, ni token. Son gratuitas.

| API | URL base pública | Documentación (Swagger) |
|---|---|---|
| X-Road Interoperabilidad | `https://xroad-api.onrender.com/api/v1/public` | `https://xroad-api.onrender.com/api/docs` |
| GOVStake 360 | `https://govstake-api.onrender.com/api/v1/public` | `https://govstake-api.onrender.com/api/docs` |

## 1. Rutas disponibles

### X-Road Interoperabilidad

| Ruta | Qué devuelve | Parámetros opcionales |
|---|---|---|
| `GET /entities` | Entidades públicas, su sector, estado X-Road y nivel de madurez | `skip`, `limit` (máx. 200), `sector_id`, `department`, `xroad_status`, `search` |
| `GET /entities/{id}` | Una entidad | — |
| `GET /sectors` | Sectores y número de entidades | — |
| `GET /services` | Catálogo de servicios activos | `skip`, `limit`, `entity_id`, `protocol` |
| `GET /kpis` | Indicadores generales (conexión X-Road, madurez) | `sector` |

### GOVStake 360

| Ruta | Qué devuelve | Parámetros opcionales |
|---|---|---|
| `GET /actors` | Actores con tipo, ubicación, clasificación Mitchell y prioridad | `page`, `page_size` (máx. 200), `tipo`, `departamento` |
| `GET /actors/{id}` | Un actor | — |
| `GET /resumen` | Totales por tipo, clasificación y prioridad | — |
| `GET /tipos` | Tipos de actor | — |

## 2. Ejemplos

**Navegador:** abrir directamente
`https://xroad-api.onrender.com/api/v1/public/entities?limit=5`

**curl:**

```bash
curl "https://xroad-api.onrender.com/api/v1/public/entities?limit=5"
curl "https://govstake-api.onrender.com/api/v1/public/actors?page=1&page_size=10"
```

**JavaScript** (funciona también desde una página web, la API permite cualquier origen):

```javascript
const r = await fetch("https://xroad-api.onrender.com/api/v1/public/entities?limit=10");
const datos = await r.json();
console.log(datos.total, datos.items);
```

**Python:**

```python
import requests

r = requests.get(
    "https://govstake-api.onrender.com/api/v1/public/actors",
    params={"page": 1, "page_size": 20},
    timeout=90,
)
print(r.json())
```

## 3. Cliente incluido (`cliente_api.py`)

Script en Python sin dependencias (Python 3.8+):

```bash
python cliente_api.py xroad entities --limit 5
python cliente_api.py xroad kpis
python cliente_api.py govstake actors --limit 10
python cliente_api.py govstake resumen
python cliente_api.py govstake GET /actors/3     # cualquier ruta pública
python cliente_api.py xroad entities --limit 100 > entidades.json
```

Desde código:

```python
from cliente_api import consultar_publico

entidades = consultar_publico("xroad", "/entities", {"limit": 10})
```

## 4. Notas

- **El primer request puede tardar ~50 s**: el plan gratuito de Render duerme el servicio tras 15 min sin uso. Usa un timeout amplio (60–90 s).
- Hay un límite de peticiones por minuto; si recibes `429`, espera un momento.
- Por protección de datos personales (Ley 1581 de 2012) la API pública **no** incluye correos, teléfonos, cargos ni nombres de personas naturales. Para eso existe la API privada con usuario, que entrega el administrador (ver `informacion/ACCESO_API_COMPANERO.md`).
