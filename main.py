import subprocess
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
    id_ejercicio: int

@app.get("/")
def estado_servidor():
    return {"mensaje": "¡Sistema en línea! Backend operativo."}

@app.post("/ejecutar")
def ejecutar_codigo(envio: EnvioEjercicio):
    if envio.lenguaje.lower() == "python":
        try:
            resultado = subprocess.run(
                ["python", "-c", envio.codigo], 
                capture_output=True, 
                text=True,           
                timeout=5            
            )
            
            if resultado.returncode == 0:
                return {"status": "completado", "salida": resultado.stdout, "errores": ""}
            else:
                return {"status": "error_codigo", "salida": resultado.stdout, "errores": resultado.stderr}
                
        except subprocess.TimeoutExpired:
            return {"status": "error", "mensaje": "El código tardó demasiado en ejecutarse."}
        except Exception as e:
            return {"status": "error", "mensaje": f"Error del servidor: {str(e)}"}
    else:
        return {"status": "error", "mensaje": "Solo soporta Python."}