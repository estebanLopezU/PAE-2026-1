"""Borra los actores demo que el backend vuelve a sembrar al arrancar (ya existen renombrados)."""
import sys
import preparar_govstake as P
P.ENV = sys.argv[1]
tok = P.req("POST", "/auth/login", {"email": P.env("ADMIN_EMAIL"), "password": P.env("ADMIN_PASSWORD")})["access_token"]
borrados = 0
while True:
    act = P.req("GET", "/actors?limit=100&page_size=100", token=tok)
    total, act = act.get("total"), act.get("items", [])
    sobran = [a for a in act if a["nombre"] in P.renombres]
    if not sobran:
        break
    for a in sobran:
        P.req("DELETE", f"/actors/{a['id']}", token=tok); borrados += 1
print("borrados", borrados, "quedan", total)
