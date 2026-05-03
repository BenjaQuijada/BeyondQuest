import os
import json
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv()

router = APIRouter()

class GenerarRequest(BaseModel):
    texto: str
    tipo: str = "Tareas"

@router.post("/generar-evaluacion")
async def generar_evaluacion(req: GenerarRequest):
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="Falta configurar GEMINI_API_KEY en el backend (.env)")
        
    genai.configure(api_key=api_key)

    prompt = f"""
Eres un profesor experto en programación universitaria y diseñador de evaluaciones técnicas. Se te ha proporcionado el siguiente material de estudio (apuntes, código, etc.).
Tu tarea es generar una evaluación rigurosa y extremadamente completa estructurada en JSON.

Material:
{req.texto}

Debes retornar EXACTAMENTE un objeto JSON con la siguiente estructura (sin formato Markdown adicional, empieza directo con {{ y termina con }}):
{{
  "titulo": "Título sugerido para la evaluación basado en el material",
  "tipo": "{req.tipo}",
  "contenido": "Un resumen en Markdown de la teoría del material. Muy bien estructurado, útil como repaso antes de programar y con explicaciones claras.",
  "preguntas": [
    {{
      "titulo": "1. Nombre del Ejercicio",
      "objetivo": "Instrucciones altamente detalladas del problema práctico a resolver. Describe el contexto, las entradas, las salidas esperadas, posibles restricciones (edge cases) y pistas si es necesario. El nivel debe ser desafiante y acorde al material.",
      "casos_prueba": [
        {{ "input": "input o ejecución", "output": "output esperado exacto" }}
      ]
    }}
  ]
}}

REGLAS ESTRICTAS QUE DEBES CUMPLIR:
1. Genera un MÍNIMO DE 5 PREGUNTAS prácticas distintas basadas en el material. Si el material es corto, expande los conceptos para crear 5 ejercicios lógicos.
2. Cada pregunta debe tener un MÍNIMO DE 10 CASOS DE PRUEBA rigurosos. Deben cubrir casos base, casos límite (edge cases) y casos de estrés.
3. ERROR CRÍTICO: NUNCA dejes la propiedad "output" vacía. Absolutamente todos los casos de prueba deben tener un "input" válido y un "output" como string (por ejemplo "True", "[]", "Error", etc., pero nunca vacío).
4. El "objetivo" de cada pregunta no puede ser solo una línea. Debe ser una descripción rica en detalles, como un problema de programación competitiva o una tarea de universidad.
5. Asegúrate de que el JSON sea perfectamente válido y escapa correctamente las comillas o saltos de línea dentro de los strings de Python.
"""

    try:
        model = genai.GenerativeModel(
            'gemini-2.5-flash',
            generation_config={"response_mime_type": "application/json"}
        )
        response = model.generate_content(prompt)
        text_response = response.text.strip()
        
        # Limpieza básica por si acaso
        if text_response.startswith("```json"):
            text_response = text_response[7:]
        if text_response.endswith("```"):
            text_response = text_response[:-3]
            
        text_response = text_response.strip()
        
        # Validar JSON
        evaluacion_json = json.loads(text_response)
        return evaluacion_json
        
    except json.JSONDecodeError as e:
        print("Error de parseo JSON:", text_response)
        raise HTTPException(status_code=500, detail="La IA no generó un JSON válido.")
    except Exception as e:
        print("Error en generación:", str(e))
        # Si falla por modelo no encontrado, intentamos listar los modelos disponibles
        if "404" in str(e):
            try:
                available = [m.name for m in genai.list_models() if 'generateContent' in m.supported_generation_methods]
                raise HTTPException(status_code=500, detail=f"Error 404 de modelo. Modelos disponibles para tu llave: {available}. (Avisale a la IA)")
            except Exception:
                pass
        raise HTTPException(status_code=500, detail=f"Error interno: {str(e)}")
