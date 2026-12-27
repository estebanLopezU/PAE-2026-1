from fastapi import APIRouter
from .endpoints import (
    auth,
    actors,
    matriz,
    compromisos,
    alertas,
    relacionamientos,
    dashboard,
    protocolo,
    reportes,
    agentgd,
    sincronizaciones,
    modelo,
    public,
    encuestas,
    validacion,
)

api_router = APIRouter()

api_router.include_router(auth.router, prefix="/auth", tags=["Auth"])
api_router.include_router(actors.router, prefix="/actors", tags=["Actores"])
api_router.include_router(matriz.router, prefix="/matriz", tags=["Matriz de priorización"])
api_router.include_router(compromisos.router, prefix="/compromisos", tags=["Compromisos"])
api_router.include_router(alertas.router, prefix="/alertas", tags=["Alertas"])
api_router.include_router(relacionamientos.router, prefix="/relacionamientos", tags=["Relacionamiento"])
api_router.include_router(dashboard.router, prefix="/dashboard", tags=["Dashboard"])
api_router.include_router(protocolo.router, prefix="/protocolo", tags=["Protocolo de participación"])
api_router.include_router(reportes.router, prefix="/reportes", tags=["Reportes"])
api_router.include_router(sincronizaciones.router, prefix="/sincronizaciones", tags=["Sincronización"])
api_router.include_router(agentgd.router, prefix="/agentgd", tags=["AgentGD"])
api_router.include_router(modelo.router, prefix="/modelo", tags=["Modelo teórico"])
api_router.include_router(public.router, prefix="/public", tags=["API publica (sin login)"])
api_router.include_router(validacion.router, prefix="/validacion", tags=["Validación de la plataforma"])
api_router.include_router(encuestas.router, prefix="/encuestas", tags=["Cuestionario de stakeholders"])
