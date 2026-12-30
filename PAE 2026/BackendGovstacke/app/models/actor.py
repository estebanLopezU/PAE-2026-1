from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Float, Boolean
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from ..database import Base


class Actor(Base):
    """Grupo de interés público - entidad principal del dominio GOVStake."""
    __tablename__ = "actores"

    id = Column(Integer, primary_key=True, index=True)
    nombre = Column(String(255), nullable=False, index=True)
    tipo = Column(String(50), nullable=False, index=True)  # ciudadania, organizaciones, veedurias, etc.
    descripcion = Column(Text)
    institucion = Column(String(255))
    cargo = Column(String(255))
    departamento = Column(String(100))
    municipio = Column(String(100))
    email = Column(String(100))
    telefono = Column(String(20))
    canales = Column(Text)  # canales preferidos de relacionamiento (JSON o texto)
    notas = Column(Text)
    es_interno = Column(Boolean, default=False)  # si pertenece a la entidad
    is_active = Column(Boolean, default=True)

    # Origen del actor: manual o sincronizado desde el catálogo de entidades públicas.
    fuente = Column(String(50), default="manual", server_default="manual", nullable=False, index=True)
    entidad_origen_id = Column(Integer, nullable=True, index=True)
    nit = Column(String(20), nullable=True, index=True)
    acronimo = Column(String(50), nullable=True)
    ultima_sync = Column(DateTime(timezone=True), nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    variables = relationship("ActorVariables", back_populates="actor", uselist=False, cascade="all, delete-orphan")
    compromisos = relationship("Compromiso", back_populates="actor", cascade="all, delete-orphan")
    alertas = relationship("Alerta", back_populates="actor", cascade="all, delete-orphan")
    relacionamientos = relationship("Relacionamiento", back_populates="actor", cascade="all, delete-orphan")
    historial = relationship("HistorialValoracion", back_populates="actor", cascade="all, delete-orphan")
    evaluaciones_ciudadanas = relationship("EvaluacionCiudadana", back_populates="actor", cascade="all, delete-orphan")

    @property
    def es_ejemplo(self) -> bool:
        """Actor del caso piloto simulado (permitido por el PAE); se retira cuando haya actores reales."""
        from ..seeds.seed_data import ACTORES_DE_EJEMPLO
        return (self.fuente or "manual") == "manual" and self.nombre in {a["nombre"] for a in ACTORES_DE_EJEMPLO}
