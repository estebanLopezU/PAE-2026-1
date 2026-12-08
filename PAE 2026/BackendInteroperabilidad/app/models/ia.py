"""Tablas del analisis con IA: historial de la red, registro de entrenamientos,
seguimiento de recomendaciones y textos redactados por el modelo de lenguaje."""

from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.sql import func

from ..database import Base


class HistorialRed(Base):
    """Foto mensual de la red. La del mes en curso se actualiza; las anteriores quedan fijas."""
    __tablename__ = "ia_historial_red"

    id = Column(Integer, primary_key=True, index=True)
    periodo = Column(String(7), nullable=False, unique=True, index=True)  # AAAA-MM
    entidades = Column(Integer, nullable=False, default=0)
    conectadas = Column(Integer, nullable=False, default=0)
    en_proceso = Column(Integer, nullable=False, default=0)
    servicios_activos = Column(Integer, nullable=False, default=0)
    madurez_promedio = Column(Float)
    calidad_datos = Column(Float)
    actualizado_en = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class EntrenamientoModelo(Base):
    """Cada vez que el modelo se entrena con datos distintos o a peticion de un administrador."""
    __tablename__ = "ia_entrenamientos"

    id = Column(Integer, primary_key=True, index=True)
    fecha = Column(DateTime(timezone=True), server_default=func.now(), index=True)
    lanzado_por = Column(String(255), nullable=False)
    motivo = Column(String(40), nullable=False)  # manual | datos nuevos
    firma_datos = Column(String(64), nullable=False)
    entrenado = Column(Boolean, nullable=False, default=False)
    algoritmo = Column(String(80))
    muestras = Column(Integer, nullable=False, default=0)
    conectadas = Column(Integer, nullable=False, default=0)
    exactitud = Column(Float)
    exactitud_balanceada = Column(Float)
    auc = Column(Float)
    linea_base = Column(Float)
    factores = Column(Text)  # JSON


class SeguimientoAccion(Base):
    """Estado que el administrador le da a una recomendacion de una entidad."""
    __tablename__ = "ia_seguimiento_acciones"
    __table_args__ = (UniqueConstraint("entity_id", "clave", name="uq_seguimiento_entidad_clave"),)

    id = Column(Integer, primary_key=True, index=True)
    entity_id = Column(Integer, ForeignKey("entities.id"), nullable=False, index=True)
    clave = Column(String(60), nullable=False)
    estado = Column(String(20), nullable=False, default="pendiente")  # pendiente | en_curso | cumplida
    nota = Column(String(500))
    actualizado_por = Column(String(255))
    actualizado_en = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class VozEntidad(Base):
    """Texto redactado por el modelo de lenguaje, guardado mientras los datos no cambien."""
    __tablename__ = "ia_voces"

    entity_id = Column(Integer, ForeignKey("entities.id"), primary_key=True)
    firma_datos = Column(String(64), nullable=False)
    texto = Column(Text, nullable=False)
    modelo = Column(String(120))
    creado_en = Column(DateTime(timezone=True), server_default=func.now())
