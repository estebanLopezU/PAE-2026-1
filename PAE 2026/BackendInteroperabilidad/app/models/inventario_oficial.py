"""Registro de cada carga de datos oficiales (inventario X-Road de la AND y madurez del MinTIC).

Cada carga guarda de dónde vino, cuándo, quién la hizo y qué cambió, para que
cualquiera pueda saber en qué fuente se apoya cada cifra.
"""
from sqlalchemy import Column, DateTime, Integer, String, Text
from sqlalchemy.sql import func

from ..database import Base


class CargaOficial(Base):
    __tablename__ = "cargas_oficiales"

    id = Column(Integer, primary_key=True, index=True)
    tipo = Column(String(20), nullable=False, index=True)    # xroad | madurez
    origen = Column(String(20), nullable=False)               # archivo | datos_gov | api
    fuente = Column(String(255))                              # p. ej. «Agencia Nacional Digital»
    fecha_fuente = Column(String(30))                         # fecha de corte que declara la fuente
    url = Column(String(600))
    disparada_por = Column(String(120))
    inicio = Column(DateTime(timezone=True), server_default=func.now())
    fin = Column(DateTime(timezone=True))
    estado = Column(String(20), default="en_curso")           # en_curso | ok | error
    resumen = Column(Text)                                    # JSON
