import subprocess
import json
import os
from typing import List
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI(title="Plataforma de Código - Proyecto BQ")

# --- LA MAGIA NUEVA: Permiso para que React se conecte ---
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Permite que cualquier puerto se conecte
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
# ---------------------------------------------------------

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

# --- UTILIDADES JSON ---
ARCHIVO_JSON = "evaluaciones.json"

def leer_evaluaciones():
    if not os.path.exists(ARCHIVO_JSON):
        return []
    with open(ARCHIVO_JSON, "r", encoding="utf-8") as f:
        return json.load(f)

def guardar_evaluaciones(datos):
    with open(ARCHIVO_JSON, "w", encoding="utf-8") as f:
        json.dump(datos, f, indent=4, ensure_ascii=False)

@app.get("/")
def estado_servidor():
    return {"mensaje": "¡Sistema en línea! Backend operativo."}

@app.get("/evaluaciones")
def obtener_evaluaciones():
    """Devuelve la lista de todas las evaluaciones guardadas."""
    return leer_evaluaciones()

@app.post("/evaluaciones")
def crear_evaluacion(evaluacion: Evaluacion):
    """Guarda una nueva evaluación en el archivo JSON."""
    evaluaciones = leer_evaluaciones()
    
    nuevo_id = len(evaluaciones) + 1
    
    preguntas_con_id = []
    for i, p in enumerate(evaluacion.preguntas):
        preguntas_con_id.append({
            "id": i + 1,
            "titulo": p.titulo,
            "objetivo": p.objetivo,
            "casos_prueba": [{"input": c.input, "output": c.output} for c in p.casos_prueba]
        })
    
    nueva_eval = {
        "id": nuevo_id,
        "titulo": evaluacion.titulo,
        "tipo": evaluacion.tipo,
        "preguntas": preguntas_con_id
    }
    
    evaluaciones.append(nueva_eval)
    guardar_evaluaciones(evaluaciones)
    
    return {"status": "creado", "mensaje": "Evaluación guardada exitosamente", "evaluacion": nueva_eval}

@app.put("/evaluaciones/{eval_id}")
def editar_evaluacion(eval_id: int, evaluacion: Evaluacion):
    evaluaciones = leer_evaluaciones()
    for i, e in enumerate(evaluaciones):
        if e["id"] == eval_id:
            preguntas_con_id = []
            for j, p in enumerate(evaluacion.preguntas):
                preguntas_con_id.append({
                    "id": j + 1,
                    "titulo": p.titulo,
                    "objetivo": p.objetivo,
                    "casos_prueba": [{"input": c.input, "output": c.output} for c in p.casos_prueba]
                })
            
            evaluaciones[i]["titulo"] = evaluacion.titulo
            evaluaciones[i]["tipo"] = evaluacion.tipo
            evaluaciones[i]["preguntas"] = preguntas_con_id
            
            guardar_evaluaciones(evaluaciones)
            return {"status": "editado", "evaluacion": evaluaciones[i]}
            
    return {"status": "error", "mensaje": "Evaluación no encontrada"}

@app.post("/ejecutar")
def ejecutar_codigo(envio: EnvioEjercicio):
    if envio.lenguaje.lower() != "python":
        return {"status": "error", "mensaje": "Solo soporta Python."}
        
    evaluaciones = leer_evaluaciones()
    evaluacion = next((e for e in evaluaciones if e["id"] == envio.id_evaluacion), None)
    
    if evaluacion:
        pregunta = next((p for p in evaluacion.get("preguntas", []) if p["id"] == envio.id_pregunta), None)
    else:
        pregunta = None
    
    # Si no hay pregunta o no tiene test cases, ejecutamos en "Modo Libre"
    if not pregunta or not pregunta.get("casos_prueba"):
        try:
            resultado = subprocess.run(
                ["python", "-c", envio.codigo], 
                capture_output=True, text=True, timeout=5
            )
            if resultado.returncode == 0:
                return {"status": "completado", "salida": resultado.stdout, "errores": ""}
            else:
                return {"status": "error_codigo", "salida": resultado.stdout, "errores": resultado.stderr}
        except subprocess.TimeoutExpired:
            return {"status": "error", "mensaje": "Tiempo excedido en la ejecución."}
        except Exception as e:
            return {"status": "error", "mensaje": str(e)}

    # --- MODO JUEZ (Auto-Grader) ---
    resultados_tests = []
    tests_pasados = 0
    casos = pregunta["casos_prueba"]
    
    for idx, caso in enumerate(casos):
        # React envia los saltos de linea de un input normal como "\\n"
        input_data = caso.get("input", "").replace("\\n", "\n")
        output_esperado = caso.get("output", "").strip()
        
        try:
            # Ejecutamos inyectando el input a stdin
            resultado = subprocess.run(
                ["python", "-c", envio.codigo],
                input=input_data,
                capture_output=True,
                text=True,
                timeout=3
            )
            
            output_obtenido = resultado.stdout.strip()
            
            if resultado.returncode != 0:
                resultados_tests.append({
                    "test": idx + 1,
                    "estado": "error",
                    "error": resultado.stderr.strip()
                })
            elif output_obtenido == output_esperado:
                tests_pasados += 1
                resultados_tests.append({
                    "test": idx + 1,
                    "estado": "pasado"
                })
            else:
                resultados_tests.append({
                    "test": idx + 1,
                    "estado": "fallado",
                    "esperado": output_esperado,
                    "obtenido": output_obtenido
                })
                
        except subprocess.TimeoutExpired:
            resultados_tests.append({
                "test": idx + 1,
                "estado": "timeout"
            })
            
    aprobado = tests_pasados == len(casos)
    
    # Preparamos un string de salida para la consola de React
    salida_consola = f"--- RESULTADOS DE EVALUACIÓN ---\nTests Pasados: {tests_pasados}/{len(casos)}\n\n"
    for r in resultados_tests:
        if r["estado"] == "pasado":
            salida_consola += f"✅ Test {r['test']}: OK\n"
        elif r["estado"] == "fallado":
            salida_consola += f"❌ Test {r['test']}: Falló\n   Esperado: {r['esperado']}\n   Obtenido: {r['obtenido']}\n"
        elif r["estado"] == "error":
            salida_consola += f"⚠️ Test {r['test']}: Error de ejecución\n   {r['error']}\n"
        elif r["estado"] == "timeout":
            salida_consola += f"⏳ Test {r['test']}: Timeout (Tardó más de 3 segundos)\n"
            
    if aprobado:
        salida_consola += "\n🎉 ¡Felicidades! Todos los casos de prueba pasaron."
        
    # Devolvemos status completado para que React lo muestre en la consola bonita
    return {
        "status": "completado",
        "salida": salida_consola,
        "errores": ""
    }