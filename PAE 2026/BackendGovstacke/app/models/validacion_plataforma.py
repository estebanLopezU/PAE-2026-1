from sqlalchemy import Boolean, Column, DateTime, Integer, String, Text
from sqlalchemy.sql import func

from ..database import Base


class ValidacionPlataforma(Base):
    """Respuesta al cuestionario de validación de la plataforma (una por cuenta).

    No guarda nombre ni datos de contacto: solo la cuenta con la que se
    respondió (para poder editarla), el perfil y las calificaciones. Los
    resultados se publican agregados.
    """
    __tablename__ = "validaciones_plataforma"

    id = Column(Integer, primary_key=True, index=True)
    usuario_email = Column(String(120), nullable=False, unique=True, index=True)
    perfil = Column(String(30), nullable=False)
    respuestas = Column(Text, nullable=False)  # {clave_item: 1-5}
    comentario = Column(Text, nullable=True)
    consentimiento = Column(Boolean, nullable=False, default=False)
    creado_en = Column(DateTime(timezone=True), server_default=func.now(), index=True)
    actualizado_en = Column(DateTime(timezone=True), nullable=True)
