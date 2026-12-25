"""Genera preguntas.json para el panel «¿Preguntas?» de una plataforma.

Lee los informes de grabación (auditoria/<prefijo>-*.json), donde el grabador
anota en qué segundo empieza y termina la respuesta de cada pregunta a fondo,
y escribe {video: [{pregunta, puntos, inicio, fin}, ...]}.

Uso: python exportar_preguntas.py govstake ../../FrontendGovstacke/public/tutoriales/preguntas.json
"""
import json, sys
from pathlib import Path

prefijo, destino = sys.argv[1], Path(sys.argv[2])
salida = {}
for informe in sorted((Path(__file__).parent / "auditoria").glob(f"{prefijo}-*.json")):
    datos = json.loads(informe.read_text(encoding="utf-8"))
    if datos.get("error"):
        sys.exit(f"{informe.name} tiene error de grabación: no se exporta")
    preguntas = [p for p in datos.get("preguntas", []) if p.get("fin", 0) > p.get("inicio", 0)]
    if preguntas:
        salida[datos["slug"]] = preguntas
destino.write_text(json.dumps(salida, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
print(destino, sum(len(v) for v in salida.values()), "preguntas en", len(salida), "videos")
