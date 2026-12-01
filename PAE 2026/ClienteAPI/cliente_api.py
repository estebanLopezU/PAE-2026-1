"""Cliente simple de consumo para las APIs del PAE 2026.

Consume, en solo lectura, las dos APIs desplegadas:
  - X-Road Interoperabilidad  -> https://xroad-api.onrender.com/api/v1
  - GOVStake 360              -> https://govstake-api.onrender.com/api/v1

Solo usa la libreria estandar de Python (3.8+); no requiere instalar nada.

Credenciales por variables de entorno (nunca en el codigo):
  PAE_API_EMAIL     correo del usuario viewer
  PAE_API_PASSWORD  contrasena entregada por el administrador

Uso:
  python cliente_api.py xroad entities
  python cliente_api.py govstake actors --limit 5
  python cliente_api.py xroad kpis
  python cliente_api.py govstake GET /dashboard      (ruta libre)
"""

from __future__ import annotations

import argparse
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request

APIS = {
    "xroad": "https://xroad-api.onrender.com/api/v1",
    "govstake": "https://govstake-api.onrender.com/api/v1",
}

# Atajos de lectura por API: nombre -> (ruta, parametros por defecto)
ATAJOS = {
    "xroad": {
        "entities": ("/entities/", {"skip": 0, "limit": 20}),
        "services": ("/services/", {"skip": 0, "limit": 20}),
        "sectors": ("/sectors/", {}),
        "kpis": ("/dashboard/kpis", {}),
        "maturity-levels": ("/maturity/levels", {}),
        "assessments": ("/maturity/assessments", {"skip": 0, "limit": 20}),
        "graph": ("/relationships/graph", {}),
    },
    "govstake": {
        "actors": ("/actors", {"page": 1, "page_size": 20}),
        "dashboard": ("/dashboard", {}),
        "matriz": ("/matriz", {}),
        "compromisos": ("/compromisos", {}),
        "alertas": ("/alertas", {}),
        "relacionamientos": ("/relacionamientos", {}),
    },
}

# El plan gratuito de Render "duerme" los servicios: el primer request tarda ~50 s.
TIMEOUT = 90


class ErrorAPI(Exception):
    """Error HTTP devuelto por la API."""

    def __init__(self, status: int, detalle: str):
        super().__init__(f"HTTP {status}: {detalle}")
        self.status = status


class ClientePAE:
    """Cliente con login JWT y renovacion automatica del token."""

    def __init__(self, base_url: str, email: str, password: str):
        self.base_url = base_url.rstrip("/")
        self.email = email
        self.password = password
        self.access_token: str | None = None
        self.refresh_token: str | None = None

    # ------------------------------------------------------------ HTTP base
    def _request(self, metodo: str, ruta: str, params=None, body=None, auth=True):
        url = self.base_url + ruta
        if params:
            url += "?" + urllib.parse.urlencode(params)
        headers = {"Accept": "application/json"}
        data = None
        if body is not None:
            data = json.dumps(body).encode("utf-8")
            headers["Content-Type"] = "application/json"
        if auth and self.access_token:
            headers["Authorization"] = f"Bearer {self.access_token}"

        req = urllib.request.Request(url, data=data, headers=headers, method=metodo)
        try:
            with urllib.request.urlopen(req, timeout=TIMEOUT) as resp:
                texto = resp.read().decode("utf-8")
                return json.loads(texto) if texto else None
        except urllib.error.HTTPError as e:
            detalle = e.read().decode("utf-8", errors="replace")
            raise ErrorAPI(e.code, detalle) from None

    # ---------------------------------------------------------- autenticacion
    def login(self) -> dict:
        datos = self._request(
            "POST",
            "/auth/login",
            body={"email": self.email, "password": self.password},
            auth=False,
        )
        self.access_token = datos["access_token"]
        self.refresh_token = datos.get("refresh_token")
        return datos.get("user", {})

    def renovar(self) -> None:
        datos = self._request(
            "POST", "/auth/refresh", body={"refresh_token": self.refresh_token}, auth=False
        )
        self.access_token = datos["access_token"]
        self.refresh_token = datos.get("refresh_token", self.refresh_token)

    def me(self) -> dict:
        return self.get("/auth/me")

    # --------------------------------------------------------------- lectura
    def get(self, ruta: str, params=None):
        """GET autenticado; si el token expiro (401) lo renueva y reintenta una vez."""
        if not self.access_token:
            self.login()
        try:
            return self._request("GET", ruta, params=params)
        except ErrorAPI as e:
            if e.status != 401:
                raise
            if self.refresh_token:
                try:
                    self.renovar()
                except ErrorAPI:
                    self.login()
            else:
                self.login()
            return self._request("GET", ruta, params=params)


def _main() -> int:
    parser = argparse.ArgumentParser(description="Cliente de consumo de las APIs PAE 2026")
    parser.add_argument("api", choices=APIS.keys(), help="API a consumir")
    parser.add_argument(
        "recurso",
        help="atajo (p. ej. entities, actors, kpis) o 'GET' seguido de una ruta libre",
    )
    parser.add_argument("ruta", nargs="?", help="ruta libre cuando recurso es GET, p. ej. /dashboard")
    parser.add_argument("--limit", type=int, help="cantidad de registros (limit o page_size)")
    parser.add_argument("--base-url", help="sobrescribe la URL base (p. ej. http://localhost:8000/api/v1)")
    args = parser.parse_args()

    email = os.environ.get("PAE_API_EMAIL")
    password = os.environ.get("PAE_API_PASSWORD")
    if not email or not password:
        print("Define PAE_API_EMAIL y PAE_API_PASSWORD antes de ejecutar.", file=sys.stderr)
        return 2

    if args.recurso.upper() == "GET":
        if not args.ruta:
            print("Indica la ruta, p. ej.: GET /dashboard", file=sys.stderr)
            return 2
        ruta, params = args.ruta, {}
    else:
        atajos = ATAJOS[args.api]
        if args.recurso not in atajos:
            print(f"Atajos disponibles para {args.api}: {', '.join(atajos)}", file=sys.stderr)
            return 2
        ruta, params = atajos[args.recurso]
        params = dict(params)
        if args.limit is not None:
            clave = "limit" if "limit" in params else "page_size" if "page_size" in params else None
            if clave:
                params[clave] = args.limit

    cliente = ClientePAE(args.base_url or APIS[args.api], email, password)
    try:
        usuario = cliente.login()
        print(f"Sesion iniciada como {usuario.get('email')} ({usuario.get('role')})", file=sys.stderr)
        resultado = cliente.get(ruta, params)
    except ErrorAPI as e:
        print(f"Error de la API: {e}", file=sys.stderr)
        return 1
    except urllib.error.URLError as e:
        print(f"No se pudo conectar: {e.reason}", file=sys.stderr)
        return 1

    print(json.dumps(resultado, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(_main())
