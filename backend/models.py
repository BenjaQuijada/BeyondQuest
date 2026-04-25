from typing import List
from pydantic import BaseModel

class EnvioEjercicio(BaseModel):
    lenguaje: str
    codigo: str
    id_evaluacion: int
    id_pregunta: int

class CasoPrueba(BaseModel):
    input: str
    output: str

class Pregunta(BaseModel):
    titulo: str
    objetivo: str
    casos_prueba: List[CasoPrueba]

class Evaluacion(BaseModel):
    titulo: str
    tipo: str
    preguntas: List[Pregunta]

class CodigoGuardar(BaseModel):
    id_evaluacion: int
    id_pregunta: int
    codigo: str
    resultados_tests: list = []

class EnvioPersonalizado(BaseModel):
    codigo: str
    input_data: str
