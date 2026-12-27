from sqlalchemy import Column, Integer, Float, String, DateTime, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from ..database import Base


class HistorialValoracion(Base):
    """Foto de la valoración de un actor cada vez que se guarda.

    Permite ver cómo se mueven los actores entre tipologías de Mitchell a lo
    largo del tiempo y deja trazabilidad de quién valoró y cuándo.
    """
    __tablename__ = "historial_valoraciones"

    id = Column(Integer, primary_key=True, index=True)
    actor_id = Column(Integer, ForeignKey("actores.id"), nullable=False, index=True)
    poder = Column(Float, default=0)
    legitimidad = Column(Float, default=0)
    urgencia = Column(Float, default=0)
    riesgo_conflicto = Column(Float, default=0)
    posicion = Column(Float, nullable=True)            # 0=oposición, 100=apoyo (fotos antiguas: vacía)
    grupo = Column(String(30), nullable=False)          # definitivo | expectante | latente | no_relevante
    tipo_mitchell = Column(String(50), nullable=True)
    relevancia = Column(Float, default=0)               # 0-100
    evaluado_por = Column(String(100), nullable=True)
    fecha = Column(DateTime(timezone=True), server_default=func.now(), index=True)

    actor = relationship("Actor", back_populates="historial")
