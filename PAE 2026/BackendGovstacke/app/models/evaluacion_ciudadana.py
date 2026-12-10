from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from ..database import Base


class EvaluacionCiudadana(Base):
    """Valoración anónima que un ciudadano hace de una entidad.

    Por minimización de datos no se guarda nada que identifique a la persona:
    ni nombre, ni correo, ni IP. Solo la calificación, el aspecto evaluado y
    un comentario opcional.
    """
    __tablename__ = "evaluaciones_ciudadanas"

    id = Column(Integer, primary_key=True, index=True)
    actor_id = Column(Integer, ForeignKey("actores.id"), nullable=False, index=True)
    calificacion = Column(Integer, nullable=False)       # 1 a 5
    aspecto = Column(String(30), nullable=False, default="general")  # atencion | transparencia | eficacia | general
    comentario = Column(Text, nullable=True)
    creado_en = Column(DateTime(timezone=True), server_default=func.now(), index=True)

    actor = relationship("Actor", back_populates="evaluaciones_ciudadanas")
