import json, urllib.request
API = "http://localhost:8000/api/v1"
WEB = "http://localhost:5173"
import os
from pathlib import Path

# .env del backend de Interoperabilidad (cuentas ADMIN_* y ANALYST_*)
ENV = os.environ.get("XR_ENV", str(Path(__file__).resolve().parents[2] / "BackendInteroperabilidad" / ".env"))
def env(k):
    for line in open(ENV, encoding="utf-8"):
        if line.startswith(k + "="):
            return line.split("=", 1)[1].strip().strip('"')
def sesion(rol):
    email, clave = (env("ADMIN_EMAIL"), env("ADMIN_PASSWORD")) if rol == "admin" else (env("ANALYST_EMAIL"), env("ANALYST_PASSWORD"))
    r = urllib.request.Request(API + "/auth/login", data=json.dumps({"email": email, "password": clave}).encode(),
                               headers={"Content-Type": "application/json"}, method="POST")
    d = json.loads(urllib.request.urlopen(r).read()); u = d["user"]
    return {"xroad_access_token": d["access_token"], "xroad_refresh_token": d.get("refresh_token") or "",
            "xroad_current_user": json.dumps({"id": u["email"], "email": u["email"], "name": u["name"], "role": u["role"]})}
