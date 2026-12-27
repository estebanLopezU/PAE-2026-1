"""Avisa qué videos tutoriales pueden haber quedado desactualizados.

Cada video explica unas pantallas (la página del frontend) y unas reglas (los
módulos del backend que calculan lo que se narra en la «Parte 2 · A fondo»).
Al grabar un video se guarda una huella (sha1) de esos archivos en
``huellas.json``. Si después cambia alguno y el video no se regraba, ``revisar``
lo avisa. La revisión corre en GitHub con cada push (workflow «Pruebas»).

Uso (desde esta carpeta):
    python huellas.py registrar govstake-alertas   # tras regrabar ese video
    python huellas.py registrar                    # todos (solo si todos están al día)
    python huellas.py revisar                      # lista los desactualizados
    python huellas.py revisar --estricto           # además termina con error
"""
import hashlib
import json
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]  # carpeta «PAE 2026»
ARCHIVO = Path(__file__).with_name("huellas.json")

GS_F = "FrontendGovstacke/src/pages/"
GS_B = "BackendGovstacke/app/"
XR_F = "FrontendInteroperabilidad/src/pages/"
XR_B = "BackendInteroperabilidad/app/"

# Qué archivos explica cada video: si cambian, el video puede haber quedado viejo.
FUENTES = {
    "govstake-dashboard": [GS_F + "Dashboard.jsx", GS_F + "LoginPage.jsx", GS_B + "api/v1/endpoints/dashboard.py",
                           GS_B + "services/inteligencia.py"],
    "govstake-fundamentos": [GS_F + "Fundamentos.jsx", GS_B + "modelo/escala.py", GS_B + "modelo/ponderacion.py"],
    "govstake-actores": [GS_F + "Actores.jsx", GS_B + "services/sincronizacion.py"],
    "govstake-matriz": [GS_F + "Matriz.jsx", GS_B + "api/v1/endpoints/matriz.py"],
    "govstake-mitchell": [GS_F + "Mitchell.jsx", GS_B + "modelo/plu.py", GS_B + "modelo/expresiones.py"],
    "govstake-compromisos": [GS_F + "Compromisos.jsx", GS_B + "services/aprendizaje.py"],
    "govstake-relacionamientos": [GS_F + "Relacionamientos.jsx"],
    "govstake-alertas": [GS_F + "Alertas.jsx", GS_B + "services/alertas.py"],
    "govstake-protocolo": [GS_F + "Protocolo.jsx", GS_B + "modelo/procedimiento.py"],
    "govstake-reportes": [GS_F + "Reportes.jsx", GS_B + "api/v1/endpoints/reportes.py"],
    "govstake-evaluar": [GS_F + "EvaluarActores.jsx"],
    "govstake-resultados": [GS_F + "ResultadosEvaluacion.jsx"],
    "govstake-validacion": [GS_F + "ValidarPlataforma.jsx", GS_B + "cuestionario/validacion.py"],
    "interop-dashboard": [XR_F + "Dashboard.jsx", XR_F + "LoginPage.jsx", XR_B + "api/v1/endpoints/dashboard.py",
                          XR_F.replace("pages/", "services/") + "informePdf.js"],
    "interop-entidades": [XR_F + "Entidades.jsx", XR_B + "api/v1/endpoints/entities.py"],
    "interop-matriz": [XR_F + "MatrizServicios.jsx"],
    "interop-mapa": [XR_F + "MapaInteractivo.jsx"],
    "interop-evaluacion": [XR_F + "EvaluacionMadurez.jsx", XR_B + "services/madurez_automatica.py",
                           XR_F.replace("pages/", "components/evaluacion/") + "EvidenciasOficiales.jsx", XR_B + "services/fuentes_oficiales.py"],
    "interop-reportes": [XR_F + "Reportes.jsx", XR_B + "api/v1/endpoints/reports.py"],
    "interop-analisis-ia": [XR_F + "AnalisisIA.jsx", XR_B + "services/predictor.py"],
}


def huella(ruta: str) -> str:
    """sha1 del archivo con saltos de línea normalizados (igual en Windows y Linux)."""
    datos = (RAIZ / ruta).read_bytes().replace(b"\r\n", b"\n")
    return hashlib.sha1(datos).hexdigest()


def cargar() -> dict:
    return json.loads(ARCHIVO.read_text(encoding="utf-8")) if ARCHIVO.exists() else {}


def registrar(slugs):
    datos = cargar()
    for slug in slugs or FUENTES:
        if slug not in FUENTES:
            sys.exit(f"Video desconocido: {slug}")
        datos[slug] = {ruta: huella(ruta) for ruta in FUENTES[slug]}
        print(f"registrado {slug}")
    ARCHIVO.write_text(json.dumps(dict(sorted(datos.items())), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def desactualizados() -> dict:
    datos = cargar()
    salida = {}
    for slug, rutas in FUENTES.items():
        guardado = datos.get(slug, {})
        cambiados = [r for r in rutas if guardado.get(r) != huella(r)]
        if cambiados:
            salida[slug] = cambiados
    return salida


def revisar(estricto: bool) -> int:
    viejos = desactualizados()
    if not viejos:
        print(f"Los {len(FUENTES)} videos están al día con sus pantallas y reglas.")
        return 0
    for slug, rutas in viejos.items():
        lista = ", ".join(Path(r).name for r in rutas)
        # Formato de anotación de GitHub Actions: aparece como advertencia en el push.
        print(f"::warning title=Video tutorial desactualizado::{slug} puede estar desactualizado: "
              f"cambió {lista}. Regrábalo (ver herramientas/tutoriales/README.md) y luego "
              f"ejecuta «python huellas.py registrar {slug}».")
    return 1 if estricto else 0


if __name__ == "__main__":
    orden = sys.argv[1] if len(sys.argv) > 1 else "revisar"
    if orden == "registrar":
        registrar(sys.argv[2:])
    elif orden == "revisar":
        sys.exit(revisar("--estricto" in sys.argv))
    else:
        sys.exit(__doc__)
