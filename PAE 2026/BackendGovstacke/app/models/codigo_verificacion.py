from sqlalchemy import Column, DateTime, Integer, String
from sqlalchemy.sql import func

from ..database import Base


class CodigoVerificacion(Base):
    """Código de 6 dígitos enviado al correo de quien responde el cuestionario sin cuenta.

    No se guarda el código, solo un resumen (hash) con la clave del servidor. Caduca en
    pocos minutos y admite pocos intentos. ``ip_huella`` es un resumen de la IP, solo
    para limitar cuántos códigos pide una misma conexión.
    """
    __tablename__ = "codigos_verificacion"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(120), nullable=False, index=True)
    codigo_hash = Column(String(64), nullable=False)
    ip_huella = Column(String(16), nullable=False, index=True)
    intentos = Column(Integer, nullable=False, default=0)
    usado = Column(Integer, nullable=False, default=0)
    expira_en = Column(DateTime(timezone=True), nullable=False)
    creado_en = Column(DateTime(timezone=True), server_default=func.now(), index=True)
