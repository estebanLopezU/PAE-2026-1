"""
Endpoints para análisis de interoperabilidad
Incluye: Portal de Datos Abiertos, X-Road, Carpeta Ciudadana, Análisis de APIs, Brechas
"""

from fastapi import APIRouter, HTTPException, Depends, Query
from sqlalchemy.orm import Session
from typing import List, Dict, Optional
from ....database import get_db
from ....security import get_current_user, require_admin
from ....services.open_data_portal import open_data_client, get_open_data_statistics, search_interop_datasets
from ....services.xroad_connector import xroad_connector, get_xroad_members, get_xroad_services, get_xroad_connectivity_report
from ....services.digital_citizen_folder import digital_citizen_client, get_digital_services, get_interoperability_report
from ....services.api_analyzer import api_analyzer, analyze_entity_api, DestinoNoPermitido
from ....services.gap_analyzer import gap_analyzer, analyze_interoperability_gaps
from ....services.semantic_validator import semantic_validator, validate_api_semantics, get_validation_errors
from ....services.report_generator import report_generator, generate_executive_summary, generate_gap_report, generate_entity_maturity_report
from ....models.entity import Entity
from ....models.service import Service
from ....services.consultas import ultima_evaluacion_por_entidad
from ....services.madurez_automatica import nivel_desde_puntaje
from ....services.predictor import NOMBRES_NIVEL
from . import dashboard
from pydantic import BaseModel
import asyncio
import time


def _error_interno(mensaje: str, exc: Exception) -> str:
    """Registra el detalle en el servidor y devuelve al usuario solo un mensaje general."""
    import logging
    logging.getLogger("interoperabilidad").error("%s: %r", mensaje, exc)
    return f"{mensaje}. Inténtalo de nuevo más tarde."


router = APIRouter()

# Caché en memoria del reporte de calidad de APIs (TTL 10 min)
_QUALITY_REPORT_CACHE: Dict[str, any] = {}


class APIAnalysisRequest(BaseModel):
    """Request para análisis de API"""
    base_url: str
    entity_name: Optional[str] = ""
    entity_code: Optional[str] = ""


class GapAnalysisRequest(BaseModel):
    """Request para análisis de brechas"""
    sector_id: Optional[int] = None
    include_inactive: bool = False


class SyncRequest(BaseModel):
    """Request para sincronización"""
    source: str  # "open_data", "xroad", "digital_citizen"
    entity_code: Optional[str] = None


# ============================================
# ENDPOINTS DE PORTAL DE DATOS ABIERTOS
# ============================================

@router.get("/open-data/statistics")
async def get_open_data_stats(current_user: Dict = Depends(get_current_user)):
    """
    Obtener estadísticas del Portal de Datos Abiertos de Colombia
    """
    try:
        stats = await get_open_data_statistics()
        return {
            "success": True,
            "data": stats
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=_error_interno("Error obteniendo estadísticas", e))


@router.get("/open-data/search")
async def search_open_data(
    query: str = Query(default="interoperabilidad", description="Término de búsqueda"),
    limit: int = Query(default=50, ge=1, le=200),
    current_user: Dict = Depends(get_current_user)
):
    """
    Buscar datasets en el Portal de Datos Abiertos
    """
    try:
        datasets = await search_interop_datasets(query)
        return {
            "success": True,
            "total": len(datasets),
            "data": datasets[:limit]
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=_error_interno("Error buscando datasets", e))


@router.get("/open-data/datasets/{sector}")
async def get_datasets_by_sector(
    sector: str,
    current_user: Dict = Depends(get_current_user)
):
    """
    Obtener datasets por sector específico
    """
    try:
        datasets = await open_data_client.get_datasets_by_sector(sector)
        await open_data_client.close()
        
        return {
            "success": True,
            "sector": sector,
            "total": len(datasets),
            "data": [
                {
                    "id": d.id,
                    "title": d.title,
                    "organization": d.organization,
                    "format": d.format,
                    "downloads": d.downloads
                }
                for d in datasets
            ]
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=_error_interno("Error obteniendo datasets", e))


@router.post("/open-data/sync")
async def sync_open_data(
    db: Session = Depends(get_db),
    current_user: Dict = Depends(require_admin)
):
    """
    Sincronizar datasets del Portal de Datos Abiertos a la base de datos
    """
    try:
        result = await open_data_client.sync_to_database(db)
        await open_data_client.close()
        
        if result.get("success"):
            return {
                "success": True,
                "message": "Sincronización completada",
                "data": result
            }
        else:
            raise HTTPException(status_code=500, detail=result.get("error", "Error desconocido"))
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=_error_interno("Error en sincronización", e))


# ============================================
# ENDPOINTS DE X-ROAD
# ============================================

@router.get("/xroad/members")
async def get_xroad_members_list(
    status: Optional[str] = Query(default=None, description="Filtrar por estado"),
    member_class: Optional[str] = Query(default=None, description="Filtrar por clase"),
    limit: int = Query(default=100, ge=1, le=500),
    current_user: Dict = Depends(get_current_user)
):
    """
    Obtener miembros registrados en X-Road Colombia
    """
    try:
        members = await xroad_connector.get_members(
            status=status,
            member_class=member_class,
            limit=limit
        )
        await xroad_connector.close()
        
        return {
            "success": True,
            "total": len(members),
            "data": [
                {
                    "member_code": m.member_code,
                    "member_name": m.member_name,
                    "member_class": m.member_class,
                    "status": m.status.value,
                    "services_count": m.services_count,
                    "last_activity": m.last_activity.isoformat()
                }
                for m in members
            ]
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=_error_interno("Error obteniendo miembros X-Road", e))


@router.get("/xroad/members/{member_code}")
async def get_xroad_member_details(
    member_code: str,
    member_class: str = Query(default="GOV", description="Clase del miembro"),
    current_user: Dict = Depends(get_current_user)
):
    """
    Obtener detalles de un miembro específico de X-Road
    """
    try:
        details = await xroad_connector.get_member_details(member_code, member_class)
        await xroad_connector.close()
        
        if details:
            return {
                "success": True,
                "data": details
            }
        else:
            raise HTTPException(status_code=404, detail=f"Miembro {member_code} no encontrado")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=_error_interno("Error obteniendo detalles", e))


@router.get("/xroad/services")
async def get_xroad_services_list(
    provider: Optional[str] = Query(default=None, description="Filtrar por proveedor"),
    protocol: Optional[str] = Query(default=None, description="Filtrar por protocolo"),
    limit: int = Query(default=100, ge=1, le=500),
    current_user: Dict = Depends(get_current_user)
):
    """
    Obtener servicios registrados en X-Road
    """
    try:
        services = await xroad_connector.get_services(
            provider_member=provider,
            protocol=protocol,
            limit=limit
        )
        await xroad_connector.close()
        
        return {
            "success": True,
            "total": len(services),
            "data": [
                {
                    "service_code": s.service_code,
                    "service_name": s.service_name,
                    "provider_member": s.provider_member,
                    "protocol": s.protocol,
                    "status": s.status,
                    "response_time": s.response_time
                }
                for s in services
            ]
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=_error_interno("Error obteniendo servicios X-Road", e))


@router.get("/xroad/services/{provider}/{service_code}/health")
async def check_xroad_service_health(
    provider: str, 
    service_code: str,
    current_user: Dict = Depends(get_current_user)
):
    """
    Verificar salud de un servicio X-Road específico
    """
    try:
        health = await xroad_connector.check_service_health(service_code, provider)
        await xroad_connector.close()
        
        return {
            "success": True,
            "data": health
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=_error_interno("Error verificando salud", e))


@router.get("/xroad/statistics")
async def get_xroad_stats(
    period_hours: int = Query(default=24, ge=1, le=168, description="Período en horas"),
    current_user: Dict = Depends(get_current_user)
):
    """
    Obtener estadísticas del nodo X-Road
    """
    try:
        stats = await xroad_connector.get_statistics(period_hours)
        await xroad_connector.close()
        
        if stats:
            return {
                "success": True,
                "data": {
                    "total_members": stats.total_members,
                    "active_members": stats.active_members,
                    "total_services": stats.total_services,
                    "active_services": stats.active_services,
                    "total_requests_24h": stats.total_requests_24h,
                    "successful_requests_24h": stats.successful_requests_24h,
                    "failed_requests_24h": stats.failed_requests_24h,
                    "average_response_time": stats.average_response_time,
                    "top_services": stats.top_services,
                    "top_members": stats.top_members
                }
            }
        else:
            return {
                "success": False,
                "message": "No se pudieron obtener estadísticas"
            }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=_error_interno("Error obteniendo estadísticas", e))


@router.get("/xroad/connectivity-report")
async def get_xroad_report(current_user: Dict = Depends(get_current_user)):
    """
    Generar reporte completo de conectividad X-Road
    """
    try:
        report = await get_xroad_connectivity_report()
        return {
            "success": True,
            "data": report
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=_error_interno("Error generando reporte", e))


@router.post("/xroad/sync")
async def sync_xroad_members(
    db: Session = Depends(get_db),
    current_user: Dict = Depends(require_admin)
):
    """
    Sincronizar miembros X-Road a la base de datos
    """
    try:
        result = await xroad_connector.sync_members_to_database(db)
        await xroad_connector.close()
        
        if result.get("success"):
            return {
                "success": True,
                "message": "Sincronización de miembros X-Road completada",
                "data": result
            }
        else:
            raise HTTPException(status_code=500, detail=result.get("error", "Error desconocido"))
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=_error_interno("Error en sincronización", e))


# ============================================
# ENDPOINTS DE CARPETA CIUDADANA DIGITAL
# ============================================

@router.get("/digital-citizen/services")
async def get_digital_citizen_services(
    category: Optional[str] = Query(default=None, description="Filtrar por categoría"),
    entity_code: Optional[str] = Query(default=None, description="Filtrar por entidad"),
    limit: int = Query(default=100, ge=1, le=500),
    current_user: Dict = Depends(get_current_user)
):
    """
    Obtener servicios de la Carpeta Ciudadana Digital
    """
    try:
        services = await digital_citizen_client.get_all_services(
            limit=limit,
            category=category,
            entity_code=entity_code
        )
        await digital_citizen_client.close()
        
        return {
            "success": True,
            "total": len(services),
            "data": [
                {
                    "id": s.id,
                    "name": s.name,
                    "entity_name": s.entity_name,
                    "category": s.category.value,
                    "status": s.status.value,
                    "api_available": s.api_available,
                    "success_rate": s.success_rate,
                    "monthly_requests": s.monthly_requests
                }
                for s in services
            ]
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=_error_interno("Error obteniendo servicios", e))


@router.get("/digital-citizen/services/{service_id}")
async def get_digital_citizen_service_details(
    service_id: str,
    current_user: Dict = Depends(get_current_user)
):
    """
    Obtener detalles de un servicio específico de la Carpeta Ciudadana
    """
    try:
        details = await digital_citizen_client.get_service_details(service_id)
        await digital_citizen_client.close()
        
        if details:
            return {
                "success": True,
                "data": details
            }
        else:
            raise HTTPException(status_code=404, detail=f"Servicio {service_id} no encontrado")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=_error_interno("Error obteniendo detalles", e))


@router.get("/digital-citizen/entities/{entity_code}/services")
async def get_entity_digital_services(
    entity_code: str,
    current_user: Dict = Depends(get_current_user)
):
    """
    Obtener servicios digitales de una entidad específica
    """
    try:
        services = await digital_citizen_client.get_services_by_entity(entity_code)
        await digital_citizen_client.close()
        
        return {
            "success": True,
            "entity_code": entity_code,
            "total": len(services),
            "data": [
                {
                    "id": s.id,
                    "name": s.name,
                    "category": s.category.value,
                    "status": s.status.value,
                    "api_available": s.api_available
                }
                for s in services
            ]
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=_error_interno("Error obteniendo servicios", e))


@router.get("/digital-citizen/statistics/{service_id}")
async def get_digital_service_stats(
    service_id: str,
    period_days: int = Query(default=30, ge=1, le=365),
    current_user: Dict = Depends(get_current_user)
):
    """
    Obtener estadísticas de uso de un servicio digital
    """
    try:
        stats = await digital_citizen_client.get_service_statistics(service_id, period_days)
        await digital_citizen_client.close()
        
        if stats:
            return {
                "success": True,
                "data": {
                    "service_id": stats.service_id,
                    "service_name": stats.service_name,
                    "total_requests": stats.total_requests,
                    "successful_requests": stats.successful_requests,
                    "failed_requests": stats.failed_requests,
                    "average_response_time": stats.average_response_time,
                    "success_rate": round(stats.successful_requests / stats.total_requests * 100, 1) if stats.total_requests > 0 else 0,
                    "peak_hours": stats.peak_hours,
                    "period_start": stats.period_start.isoformat(),
                    "period_end": stats.period_end.isoformat()
                }
            }
        else:
            raise HTTPException(status_code=404, detail=f"Estadísticas no disponibles para {service_id}")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=_error_interno("Error obteniendo estadísticas", e))


@router.get("/digital-citizen/interoperability-report")
async def get_digital_citizen_report(current_user: Dict = Depends(get_current_user)):
    """
    Generar reporte de interoperabilidad de la Carpeta Ciudadana Digital
    """
    try:
        report = await get_interoperability_report()
        return {
            "success": True,
            "data": report
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=_error_interno("Error generando reporte", e))


@router.post("/digital-citizen/sync")
async def sync_digital_citizen_services(
    db: Session = Depends(get_db),
    current_user: Dict = Depends(require_admin)
):
    """
    Sincronizar servicios de la Carpeta Ciudadana a la base de datos
    """
    try:
        result = await digital_citizen_client.sync_services_to_database(db)
        await digital_citizen_client.close()
        
        if result.get("success"):
            return {
                "success": True,
                "message": "Sincronización de servicios digitales completada",
                "data": result
            }
        else:
            raise HTTPException(status_code=500, detail=result.get("error", "Error desconocido"))
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=_error_interno("Error en sincronización", e))


# ============================================
# ENDPOINTS DE ANÁLISIS DE APIs
# ============================================

@router.post("/api-analysis/analyze")
async def analyze_single_api(
    request: APIAnalysisRequest,
    current_user: Dict = Depends(get_current_user)
):
    """
    Analizar una API gubernamental específica
    """
    try:
        analysis = await analyze_entity_api(
            base_url=request.base_url,
            entity_name=request.entity_name,
            entity_code=request.entity_code
        )
        
        return {
            "success": True,
            "data": analysis
        }
    except DestinoNoPermitido as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception:
        raise HTTPException(status_code=500, detail="No se pudo analizar la API.")


@router.post("/api-analysis/batch")
async def analyze_multiple_apis(
    entity_ids: List[int],
    db: Session = Depends(get_db),
    current_user: Dict = Depends(get_current_user)
):
    """
    Analizar APIs de múltiples entidades
    """
    if current_user.get("role") != "admin" and len(entity_ids) > 20:
        raise HTTPException(status_code=400, detail="Se pueden analizar hasta 20 entidades a la vez.")
    try:
        # Obtener entidades
        entities = db.query(Entity).filter(
            Entity.id.in_(entity_ids),
            Entity.is_active == True
        ).all()
        
        if not entities:
            raise HTTPException(status_code=404, detail="No se encontraron entidades")
        
        # Preparar datos para análisis
        entities_data = []
        for entity in entities:
            if entity.website:  # Solo analizar si tiene sitio web
                entities_data.append({
                    "name": entity.name,
                    "code": entity.acronym or entity.nit,
                    "url_api": entity.website
                })
        
        if not entities_data:
            return {
                "success": False,
                "message": "Ninguna entidad tiene sitio web configurado"
            }
        
        # Analizar APIs
        analyses = await api_analyzer.analyze_multiple_entities(entities_data)
        await api_analyzer.close()
        
        # Generar reporte de calidad
        quality_report = await api_analyzer.generate_quality_report(analyses)
        
        return {
            "success": True,
            "total_analyzed": len(analyses),
            "data": {
                "analyses": [
                    {
                        "entity_name": a.entity_name,
                        "protocol": a.protocol.value,
                        "has_documentation": a.has_documentation,
                        "quality_score": a.quality_score,
                        "quality_level": a.quality_level.value,
                        "issues_count": len(a.issues),
                        "recommendations_count": len(a.recommendations)
                    }
                    for a in analyses
                ],
                "quality_report": quality_report
            }
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=_error_interno("Error en análisis batch", e))


@router.get("/api-analysis/quality-report")
async def get_api_quality_report(
    db: Session = Depends(get_db),
    current_user: Dict = Depends(get_current_user)
):
    """
    Generar reporte general de calidad de APIs.

    El análisis consulta los sitios web de las entidades en vivo, por lo que el
    resultado se guarda en caché 10 minutos para que las llamadas siguientes sean
    instantáneas (y no se repita el barrido completo contra Internet).
    """
    global _QUALITY_REPORT_CACHE

    ahora = time.monotonic()
    if _QUALITY_REPORT_CACHE and (ahora - _QUALITY_REPORT_CACHE["ts"]) < 600:
        return {
            "success": True,
            "cached": True,
            "data": _QUALITY_REPORT_CACHE["data"]
        }

    try:
        # Obtener entidades activas
        entities = db.query(Entity).filter(Entity.is_active == True).limit(50).all()

        entities_data = []
        for entity in entities:
            if entity.website:
                entities_data.append({
                    "name": entity.name,
                    "code": entity.acronym or entity.nit,
                    "url_api": entity.website
                })

        if not entities_data:
            return {
                "success": False,
                "message": "No hay entidades con sitio web para analizar"
            }

        analyses = await api_analyzer.analyze_multiple_entities(entities_data)
        report = await api_analyzer.generate_quality_report(analyses)

        _QUALITY_REPORT_CACHE = {"ts": ahora, "data": report}

        return {
            "success": True,
            "cached": False,
            "data": report
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=_error_interno("Error generando reporte", e))


# ============================================
# ENDPOINTS DE ANÁLISIS DE BRECHAS
# ============================================

def _build_gap_sources(entities, services):
    """Construye las fuentes del análisis de brechas a partir de los modelos ORM.

    ``GapAnalyzer.analyze_ecosystem()`` requiere tres colecciones: servicios, APIs
    y documentos. Aquí se derivan de las entidades y servicios de la base de datos.
    """
    entities_data: List[Dict] = []
    services_data: List[Dict] = []
    apis_data: List[Dict] = []
    documents_data: List[Dict] = []

    for e in entities:
        entity_code = e.acronym or e.nit or ""
        entities_data.append({
            "name": e.name,
            "code": entity_code,
            "sector": e.sector.name if e.sector else "Sin sector",
            "xroad_status": e.xroad_status,
            "department": e.department,
            "website": e.website,
        })
        if e.website:
            documents_data.append({
                "entity_code": entity_code or e.name,
                "entity_name": e.name,
                "type": "Technical",
                "url": e.website,
            })

    for s in services:
        entity = s.entity
        entity_name = entity.name if entity else ""
        entity_code = (entity.acronym or entity.nit or "") if entity else ""
        base_url = s.endpoint_url or (entity.website if entity else "") or ""
        auth_methods = ["OAuth2", "API Key"] if s.security_standard else []

        services_data.append({
            "name": s.name,
            "code": s.code,
            "category": s.category,
            "entity_name": entity_name,
            "entity_code": entity_code,
            "protocol": s.protocol,
            "status": s.status,
            "success_rate": 100,
            "documentation_url": s.documentation_url,
            "base_url": base_url,
            "url": base_url,
            "authentication_methods": auth_methods,
            "avg_response_time": 0.5,
        })

        apis_data.append({
            "entity_name": entity_name,
            "entity_code": entity_code,
            "protocol": s.protocol or "REST",
            "is_available": bool(base_url),
            "has_documentation": bool(s.documentation_url),
            "base_url": base_url,
            "url": base_url,
            "authentication_methods": auth_methods,
            "avg_response_time": 0.5,
        })

        if s.documentation_url:
            documents_data.append({
                "entity_code": entity_code,
                "entity_name": entity_name,
                "type": "API",
                "url": s.documentation_url,
            })

    return entities_data, services_data, apis_data, documents_data

async def _reporte_brechas(db: Session, sector_id: Optional[int] = None) -> Dict:
    """Analisis de brechas con las entidades y servicios activos de la base de datos."""
    entities_query = db.query(Entity).filter(Entity.is_active == True)
    if sector_id:
        entities_query = entities_query.filter(Entity.sector_id == sector_id)
    entities = entities_query.all()
    services = db.query(Service).filter(Service.status == "active")
    if sector_id:
        services = services.filter(Service.entity_id.in_([e.id for e in entities]))
    services = services.all()
    _, services_data, apis_data, documents_data = _build_gap_sources(entities, services)
    gaps = await gap_analyzer.analyze_ecosystem(services_data, apis_data, documents_data)
    return await gap_analyzer.generate_detailed_report(gaps)


def _madurez(db: Session, entity_id: Optional[int] = None) -> Dict:
    """Madurez real: la ultima evaluacion de una entidad o el promedio de todas.

    Usa la ultima evaluacion de cada entidad activa (como el Dashboard), asi los
    reportes cambian solos cuando se evalua, se registra o se edita una entidad.
    """
    ultimas = ultima_evaluacion_por_entidad(db)
    if entity_id is not None:
        evaluaciones = [ultimas[entity_id]] if entity_id in ultimas else []
    else:
        activas = {i for (i,) in db.query(Entity.id).filter(Entity.is_active == True)}
        evaluaciones = [ev for eid, ev in ultimas.items() if eid in activas]
    if not evaluaciones:
        return {"overall_score": 0, "level": "sin evaluación", "dimensions": {}, "evaluated_entities": 0}

    def promedio(campo):
        return round(sum(getattr(ev, campo) or 0 for ev in evaluaciones) / len(evaluaciones), 1)

    puntaje = promedio("overall_score")
    datos = {
        "overall_score": puntaje,
        "level": NOMBRES_NIVEL[nivel_desde_puntaje(puntaje)],
        "dimensions": {
            "legal": promedio("legal_domain_score"),
            "organizational": promedio("organizational_domain_score"),
            "semantic": promedio("semantic_domain_score"),
            "technical": promedio("technical_domain_score"),
        },
        "evaluated_entities": len(evaluaciones),
    }
    if entity_id is not None:
        ev = evaluaciones[0]
        datos["assessment_date"] = ev.assessment_date.isoformat() if ev.assessment_date else None
        datos["recommendations"] = [r.strip("-• ").strip() for r in (ev.recommendations or "").splitlines() if r.strip()]
    return datos


@router.post("/gaps/analyze")
async def analyze_gaps(
    request: GapAnalysisRequest,
    db: Session = Depends(get_db),
    current_user: Dict = Depends(get_current_user)
):
    """
    Analizar brechas de interoperabilidad en el ecosistema
    """
    try:
        report = await _reporte_brechas(db, request.sector_id)
        
        return {
            "success": True,
            "data": report
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=_error_interno("Error analizando brechas", e))


@router.get("/gaps/report")
async def get_gaps_report(
    sector_id: Optional[int] = Query(default=None),
    db: Session = Depends(get_db),
    current_user: Dict = Depends(get_current_user)
):
    """
    Obtener reporte de brechas de interoperabilidad
    """
    try:
        report = await _reporte_brechas(db, sector_id)
        
        return {
            "success": True,
            "data": report
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=_error_interno("Error obteniendo reporte", e))


# ============================================
# ENDPOINT DE SINCRONIZACIÓN GENERAL
# ============================================

@router.post("/sync/all")
async def sync_all_sources(
    db: Session = Depends(get_db),
    current_user: Dict = Depends(require_admin)
):
    """
    Sincronizar todas las fuentes de datos
    """
    try:
        results = {}
        
        # Sincronizar Portal de Datos Abiertos
        try:
            open_data_result = await open_data_client.sync_to_database(db)
            results["open_data"] = open_data_result
        except Exception as e:
            results["open_data"] = {"success": False, "error": str(e)}
        
        # Sincronizar X-Road
        try:
            xroad_result = await xroad_connector.sync_members_to_database(db)
            results["xroad"] = xroad_result
        except Exception as e:
            results["xroad"] = {"success": False, "error": str(e)}
        
        # Sincronizar Carpeta Ciudadana
        try:
            citizen_result = await digital_citizen_client.sync_services_to_database(db)
            results["digital_citizen"] = citizen_result
        except Exception as e:
            results["digital_citizen"] = {"success": False, "error": str(e)}
        
        # Cerrar conexiones
        await open_data_client.close()
        await xroad_connector.close()
        await digital_citizen_client.close()
        
        # Calcular totales
        total_created = sum(r.get("created", 0) for r in results.values() if isinstance(r, dict))
        total_updated = sum(r.get("updated", 0) for r in results.values() if isinstance(r, dict))
        total_errors = sum(r.get("errors", 0) for r in results.values() if isinstance(r, dict))
        
        return {
            "success": True,
            "message": "Sincronización completa finalizada",
            "data": {
                "sources": results,
                "totals": {
                    "created": total_created,
                    "updated": total_updated,
                    "errors": total_errors
                }
            }
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=_error_interno("Error en sincronización general", e))


# ============================================
# ENDPOINTS DE VALIDACIÓN SEMÁNTICA
# ============================================

class ValidationRequest(BaseModel):
    """Request para validación semántica"""
    api_spec: Dict
    api_name: Optional[str] = "Unknown"
    api_version: Optional[str] = "v1"


@router.post("/validation/semantic")
async def validate_api_semantic(
    request: ValidationRequest,
    current_user: Dict = Depends(get_current_user)
):
    """
    Validar semántica de una especificación API (OpenAPI/Swagger)
    """
    try:
        result = await validate_api_semantics(
            api_spec=request.api_spec,
            api_name=request.api_name,
            api_version=request.api_version
        )
        
        return {
            "success": True,
            "data": result
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=_error_interno("Error validando API", e))


@router.post("/validation/errors")
async def get_api_validation_errors(
    request: ValidationRequest,
    current_user: Dict = Depends(get_current_user),
):
    """
    Obtener solo errores de validación semántica
    """
    try:
        errors = await get_validation_errors(
            api_spec=request.api_spec,
            api_name=request.api_name,
            api_version=request.api_version
        )
        
        return {
            "success": True,
            "total_errors": len(errors),
            "data": errors
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=_error_interno("Error obteniendo errores", e))


# ============================================
# ENDPOINTS DE GENERACIÓN DE REPORTES
# ============================================

class ReportRequest(BaseModel):
    """Request para generación de reportes"""
    report_type: str  # "executive", "technical", "gap_analysis", "maturity"
    format: Optional[str] = "json"  # "json", "html", "pdf"
    entity_id: Optional[int] = None
    sector_id: Optional[int] = None


@router.post("/reports/generate")
async def generate_report(
    request: ReportRequest,
    db: Session = Depends(get_db),
    current_user: Dict = Depends(get_current_user),
):
    """
    Generar reporte de interoperabilidad
    """
    try:
        if request.report_type == "executive":
            entities = db.query(Entity).filter(Entity.is_active == True).all()
            services = db.query(Service).all()
            entities_data = [
                {"name": e.name, "sector_name": e.sector.name if e.sector else "Sin sector"}
                for e in entities
            ]
            services_data = [
                {"name": s.name, "status": s.status, "category": s.category}
                for s in services
            ]
            report = await generate_executive_summary(
                maturity_data=_madurez(db),
                services_data=services_data,
                entities_data=entities_data,
                gaps_data=await _reporte_brechas(db, request.sector_id),
                format=request.format
            )

        elif request.report_type == "maturity":
            if not request.entity_id:
                raise HTTPException(status_code=400, detail="entity_id requerido para reporte de madurez")
            entity = db.query(Entity).filter(Entity.id == request.entity_id).first()
            if not entity:
                raise HTTPException(status_code=404, detail="Entidad no encontrada")
            report = await generate_entity_maturity_report(
                maturity_data=_madurez(db, entity.id),
                entity_name=entity.name,
                format=request.format
            )

        elif request.report_type == "gap_analysis":
            gaps_data = await _reporte_brechas(db, request.sector_id)
            report = await generate_gap_report(
                gaps_data=gaps_data,
                recommendations=gaps_data.get("top_recommendations", []),
                format=request.format
            )

        else:
            raise HTTPException(status_code=400, detail=f"Tipo de reporte no soportado: {request.report_type}")
        
        return {
            "success": True,
            "data": report
        }
    except HTTPException:
        raise
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=_error_interno("Error generando reporte", e))


@router.get("/reports/types")
async def get_report_types():
    """
    Obtener tipos de reportes disponibles
    """
    return {
        "success": True,
        "data": [
            {
                "type": "executive",
                "name": "Reporte Ejecutivo",
                "description": "Resumen general del estado de interoperabilidad",
                "formats": ["json", "html", "pdf"]
            },
            {
                "type": "technical",
                "name": "Reporte Técnico",
                "description": "Análisis detallado de APIs y servicios",
                "formats": ["json", "html", "pdf"]
            },
            {
                "type": "gap_analysis",
                "name": "Análisis de Brechas",
                "description": "Identificación de gaps de interoperabilidad",
                "formats": ["json", "html", "pdf"]
            },
            {
                "type": "maturity",
                "name": "Evaluación de Madurez",
                "description": "Evaluación del nivel de madurez de interoperabilidad",
                "formats": ["json", "html", "pdf"]
            }
        ]
    }


# ============================================
# ENDPOINT DASHBOARD PRINCIPAL
# ============================================

# Estos endpoints repiten, con el envoltorio {success, data}, los del Dashboard
# (/api/v1/dashboard/...). Delegan en ellos para que las cifras sean siempre las
# mismas y se actualicen solas con cada entidad o servicio nuevo.

@router.get("/dashboard/kpis")
async def get_dashboard_kpis(
    db: Session = Depends(get_db),
    current_user: Dict = Depends(get_current_user)
):
    """KPIs principales del dashboard (mismas cifras que /api/v1/dashboard/kpis)."""
    return {"success": True, "data": dashboard.get_dashboard_kpis(None, db, current_user)}


@router.get("/dashboard/by-sector")
async def get_dashboard_by_sector(
    db: Session = Depends(get_db),
    current_user: Dict = Depends(get_current_user)
):
    """Entidades activas por sector."""
    return {"success": True, "data": dashboard.get_entities_by_sector(db, current_user)}


@router.get("/dashboard/by-xroad-status")
async def get_dashboard_by_xroad_status(
    db: Session = Depends(get_db),
    current_user: Dict = Depends(get_current_user)
):
    """Entidades activas por estado de conexion X-Road."""
    return {"success": True, "data": dashboard.get_xroad_status_distribution(None, db, current_user)}


@router.get("/dashboard/statistics")
async def get_dashboard_statistics(
    db: Session = Depends(get_db),
    current_user: Dict = Depends(get_current_user)
):
    """Resumen del ecosistema calculado con los datos de la base."""
    kpis = dashboard.get_dashboard_kpis(None, db, current_user)
    madurez = _madurez(db)
    total = kpis["total_entities"]
    evaluadas = sum(kpis["maturity_distribution"].values())
    return {
        "success": True,
        "data": {
            "total_entities": total,
            "connected_entities": kpis["xroad_connected"],
            "pending_entities": kpis["xroad_pending"],
            "total_services": db.query(Service).count(),
            "active_services": kpis["total_services"],
            "connectivity_rate": kpis["xroad_connection_rate"],
            "average_maturity": kpis["average_maturity_score"],
            "maturity_level": madurez["level"],
            "sectors_distribution": dashboard.get_entities_by_sector(db, current_user),
            "connectivity_status": [
                {"status": "Conectado", "count": kpis["xroad_connected"], "color": "#50C878"},
                {"status": "Pendiente", "count": kpis["xroad_pending"], "color": "#F59E0B"},
                {"status": "Sin conexión", "count": kpis["xroad_not_connected"], "color": "#EF4444"},
            ],
            "maturity_levels": [
                {"level": NOMBRES_NIVEL[n], "count": c, "percent": round(100 * c / evaluadas) if evaluadas else 0}
                for n, c in kpis["maturity_distribution"].items()
            ],
        }
    }
