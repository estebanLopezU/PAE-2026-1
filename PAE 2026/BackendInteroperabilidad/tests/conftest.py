"""Configuracion comun de las pruebas."""
import os

# Las pruebas nunca consultan las fuentes oficiales en internet por su cuenta.
os.environ.setdefault("FUENTES_SYNC_HORAS", "0")
