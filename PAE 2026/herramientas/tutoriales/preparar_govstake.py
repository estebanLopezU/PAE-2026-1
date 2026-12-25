"""Carga datos de ejemplo realistas en la copia local de GOVStake para grabar los tutoriales."""
import json, sys, urllib.request
from datetime import date, timedelta

API = "http://localhost:8002/api/v1"
ENV = sys.argv[1] if len(sys.argv) > 1 else None  # ruta al .env del backend


def env(k):
    for line in open(ENV, encoding="utf-8"):
        if line.startswith(k + "="):
            return line.split("=", 1)[1].strip().strip('"')


def req(method, path, body=None, token=None):
    data = json.dumps(body).encode() if body is not None else None
    r = urllib.request.Request(API + path, data=data, method=method, headers={"Content-Type": "application/json"})
    if token:
        r.add_header("Authorization", f"Bearer {token}")
    with urllib.request.urlopen(r) as resp:
        t = resp.read()
        return json.loads(t) if t else None


renombres = {
    "Alcaldía de [Municipio]": ("Alcaldía de Tunja", "Boyacá", "Tunja"),
    "Concejo Municipal": ("Concejo Municipal de Tunja", "Boyacá", "Tunja"),
    "Veeduría Ciudadana": ("Veeduría Ciudadana Tunja Transparente", "Boyacá", "Tunja"),
    "Comunidad Local / Ciudadanía": ("Comunidad del barrio Las Nieves", "Boyacá", "Tunja"),
    "Empresa de Servicios Públicos Regional": ("Empresa de Servicios Públicos de Boyacá", "Boyacá", "Tunja"),
    "Universidad Pública Local": ("Universidad Pedagógica y Tecnológica de Colombia", "Boyacá", "Tunja"),
    "Medios de Comunicación Regionales": ("Medios regionales de Boyacá", "Boyacá", "Tunja"),
    "Entidad de Control (Contraloría/Procuraduría)": ("Contraloría General de Boyacá", "Boyacá", "Tunja"),
    "Asociación de Usuarios / JAC": ("Junta de Acción Comunal Centro", "Boyacá", "Tunja"),
    "Gobernación Departamental": ("Gobernación de Boyacá", "Boyacá", "Tunja"),
}


if __name__ == "__main__":
    tok = req("POST", "/auth/login", {"email": env("ADMIN_EMAIL"), "password": env("ADMIN_PASSWORD")})["access_token"]
    actores = req("GET", "/actors?limit=200", token=tok)
    actores = actores.get("items", actores) if isinstance(actores, dict) else actores
    por_nombre = {a["nombre"]: a for a in actores}

    ids = {}
    for viejo, (nuevo, dep, mun) in renombres.items():
        a = por_nombre.get(viejo) or por_nombre.get(nuevo)
        if a:
            req("PUT", f"/actors/{a['id']}", {"nombre": nuevo, "departamento": dep, "municipio": mun}, tok)
            ids[nuevo] = a["id"]

    nuevos = [
        {"nombre": "Presidencia de la República", "tipo": "entidad_publica", "institucion": "Departamento Administrativo de la Presidencia",
         "departamento": "Bogotá D.C.", "municipio": "Bogotá", "fuente": "entidad_publica", "nit": "899999083",
         "descripcion": "Entidad sincronizada desde Interoperabilidad X-Road."},
        {"nombre": "Ministerio de Tecnologías de la Información y las Comunicaciones", "tipo": "entidad_publica", "institucion": "MinTIC",
         "departamento": "Bogotá D.C.", "municipio": "Bogotá", "fuente": "entidad_publica", "nit": "899999053",
         "descripcion": "Entidad sincronizada desde Interoperabilidad X-Road."},
        {"nombre": "Departamento Nacional de Planeación", "tipo": "entidad_publica", "institucion": "DNP",
         "departamento": "Bogotá D.C.", "municipio": "Bogotá", "fuente": "entidad_publica", "nit": "899999011",
         "descripcion": "Entidad sincronizada desde Interoperabilidad X-Road."},
    ]
    existentes = {a["nombre"] for a in actores}
    for n in nuevos:
        if n["nombre"] not in existentes:
            ids[n["nombre"]] = req("POST", "/actors", n, tok)["id"]

    hoy = date.today()
    compromisos = [
        ("Alcaldía de Tunja", "Mesa de trabajo sobre el plan de movilidad", "en_progreso", "alta", -20, 10),
        ("Veeduría Ciudadana Tunja Transparente", "Entregar informe de avance del contrato de acueducto", "pendiente", "alta", -40, -5),
        ("Concejo Municipal de Tunja", "Presentar el proyecto de presupuesto participativo", "pendiente", "media", -10, 25),
        ("Universidad Pedagógica y Tecnológica de Colombia", "Convenio de prácticas para estudiantes", "cumplido", "media", -60, -15),
    ]
    for actor, titulo, estado, prio, ini, fin in compromisos:
        req("POST", "/compromisos", {"actor_id": ids[actor], "titulo": titulo, "descripcion": titulo, "estado": estado, "prioridad": prio,
                                     "fecha_compromiso": str(hoy + timedelta(days=ini)), "fecha_vencimiento": str(hoy + timedelta(days=fin))}, tok)

    interacciones = [
        ("Alcaldía de Tunja", "reunion", "Reunión de seguimiento al plan de movilidad", "Se acordó una mesa técnica mensual", -3),
        ("Veeduría Ciudadana Tunja Transparente", "audiencia", "Audiencia pública sobre el contrato de acueducto", "La veeduría pidió un informe de avance", -12),
        ("Comunidad del barrio Las Nieves", "consulta", "Consulta sobre obras en el barrio", "Se recogieron 35 aportes de la comunidad", -25),
        ("Medios regionales de Boyacá", "correo", "Envío de boletín de prensa", "Publicado en dos medios", -6),
    ]
    for actor, tipo, desc, res, d in interacciones:
        req("POST", "/relacionamientos", {"actor_id": ids[actor], "tipo": tipo, "descripcion": desc, "resultado": res,
                                          "fecha": str(hoy + timedelta(days=d))}, tok)

    req("POST", "/alertas/evaluar", None, tok)
    print("listo", len(ids), "actores")
