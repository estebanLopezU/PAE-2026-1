from fastapi import APIRouter
from .endpoints import auth, sectors, entities, services, maturity, dashboard, reports, ai_analysis, interoperability, relationships, agentgd, public, seguridad, fuentes_oficiales, inventario_oficial

api_router = APIRouter()

api_router.include_router(auth.router, prefix="/auth", tags=["Auth"])
api_router.include_router(sectors.router, prefix="/sectors", tags=["Sectores"])
api_router.include_router(entities.router, prefix="/entities", tags=["Entidades"])
api_router.include_router(services.router, prefix="/services", tags=["Servicios"])
api_router.include_router(maturity.router, prefix="/maturity", tags=["Madurez"])
api_router.include_router(dashboard.router, prefix="/dashboard", tags=["Dashboard"])
api_router.include_router(reports.router, prefix="/reports", tags=["Reportes"])
api_router.include_router(ai_analysis.router, prefix="/ai", tags=["Análisis IA"])
api_router.include_router(interoperability.router, prefix="/interop", tags=["Interoperabilidad"])
api_router.include_router(relationships.router, prefix="/relationships", tags=["Relaciones"])
api_router.include_router(agentgd.router, prefix="/agentgd", tags=["AgentGD"])
api_router.include_router(public.router, prefix="/public", tags=["API publica (sin login)"])
api_router.include_router(seguridad.router, prefix="/seguridad", tags=["Seguridad"])
api_router.include_router(fuentes_oficiales.router, prefix="/fuentes-oficiales", tags=["Fuentes oficiales"])
api_router.include_router(inventario_oficial.router, prefix="/inventario-oficial", tags=["Inventario oficial (AND y MinTIC)"])
