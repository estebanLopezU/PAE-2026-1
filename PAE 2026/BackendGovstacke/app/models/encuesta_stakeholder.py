from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from ..database import Base


class EncuestaStakeholder(Base):
    """Cuestionario de liderazgo y grupos de interés respondido por una persona.

    Guarda datos personales (nombre, correo, cargo) porque el instrumento los
    pide. Solo el administrador los ve; los demás usuarios ven resultados
    agregados y anónimos. Las listas (estudios, cargos) y las secciones
    opcionales se guardan como JSON.
    """
    __tablename__ = "encuestas_stakeholder"

    id = Column(Integer, primary_key=True, index=True)
    # Cuenta con la que se inició sesión para responder.
    usuario_email = Column(String(120), nullable=False, index=True)

    tipo_persona = Column(String(20), nullable=False)  # natural | juridica
    nombre = Column(String(200), nullable=False)
    nit = Column(String(30), nullable=True)
    sexo = Column(String(20), nullable=True)
    email = Column(String(120), nullable=False)
    cargo_actual = Column(String(200), nullable=True)
    situacion_laboral = Column(String(30), nullable=False)
    organizacion = Column(String(200), nullable=True)
    rango_edad = Column(String(20), nullable=True)
    distancia_jerarquica = Column(Integer, nullable=True)
    anos_organizacion = Column(Integer, nullable=True)
    anos_cargo = Column(Integer, nullable=True)

    estudios = Column(Text, nullable=False, default="[]")
    cargos = Column(Text, nullable=False, default="[]")
    perfil_cargo = Column(Text, nullable=True)  # {variable: {categoria: 0-3}}
    liderazgo = Column(Text, nullable=True)  # {numero: letra}

    consentimiento = Column(Boolean, nullable=False, default=False)
    notificacion = Column(String(30), nullable=True)  # enviada | sin_configurar | error

    creado_en = Column(DateTime(timezone=True), server_default=func.now(), index=True)
    actualizado_en = Column(DateTime(timezone=True), nullable=True)

    evaluaciones = relationship(
        "EncuestaActor", back_populates="encuesta", cascade="all, delete-orphan"
    )


class EncuestaActor(Base):
    """Evaluación de un actor dentro de una encuesta: una calificación por rama."""
    __tablename__ = "encuestas_actor"

    id = Column(Integer, primary_key=True, index=True)
    encuesta_id = Column(Integer, ForeignKey("encuestas_stakeholder.id", ondelete="CASCADE"), nullable=False, index=True)
    actor_id = Column(Integer, ForeignKey("actores.id", ondelete="CASCADE"), nullable=False, index=True)
    # {rama: {"poder": 0-3, "legitimidad": 0-3, "urgencia": 0-3, "frecuencia": 0-3}}
    ramas = Column(Text, nullable=False)

    encuesta = relationship("EncuestaStakeholder", back_populates="evaluaciones")
    actor = relationship("Actor")
