"""Evidencias de fuentes oficiales publicas (FURAG, ITA y datos.gov.co).

La plataforma las consulta sola y las guarda aqui para mostrarlas al lado de la
evaluacion de madurez de cada entidad. Nada de esto se escribe a mano.
"""
from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.sql import func

from ..database import Base


class FuenteEntidad(Base):
    """Como se llama la entidad en cada fuente oficial (codigo SIGEP, NIT, atribucion)."""

    __tablename__ = "fuentes_entidad"

    id = Column(Integer, primary_key=True, index=True)
    entity_id = Column(Integer, ForeignKey("entities.id"), nullable=False, unique=True, index=True)
    codigo_sigep = Column(String(20))
    nit_ita = Column(String(20))
    atribuciones = Column(Text)  # lista JSON de nombres exactos en datos.gov.co
    origen = Column(String(20), default="revisado")  # revisado | automatico
    actualizado_en = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class EvidenciaOficial(Base):
    """Ultimo dato encontrado de una entidad en una fuente oficial."""

    __tablename__ = "evidencias_oficiales"
    __table_args__ = (UniqueConstraint("entity_id", "fuente", name="uq_evidencia_entidad_fuente"),)

    id = Column(Integer, primary_key=True, index=True)
    entity_id = Column(Integer, ForeignKey("entities.id"), nullable=False, index=True)
    fuente = Column(String(30), nullable=False)  # furag | ita | datos_abiertos
    vigencia = Column(String(30))
    puntaje = Column(Float)
    detalle = Column(Text)  # JSON con el detalle de la fuente
    url_verificacion = Column(String(600))
    consultado_en = Column(DateTime(timezone=True), server_default=func.now())


class SincronizacionFuentes(Base):
    """Registro de cada consulta a las fuentes oficiales."""

    __tablename__ = "sincronizaciones_fuentes"

    id = Column(Integer, primary_key=True, index=True)
    inicio = Column(DateTime(timezone=True), server_default=func.now())
    fin = Column(DateTime(timezone=True))
    estado = Column(String(20), default="en_curso")  # en_curso | ok | parcial | error
    disparada_por = Column(String(120))
    resumen = Column(Text)  # JSON
