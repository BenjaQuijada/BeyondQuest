from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import evaluaciones, ejecucion, generador

app = FastAPI(title="Plataforma de Código - Proyecto BQ")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Permite que cualquier puerto se conecte
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(evaluaciones.router)
app.include_router(ejecucion.router)
app.include_router(generador.router)


@app.get("/")
def estado_servidor():
    return {"mensaje": "¡Sistema en línea! Backend operativo."}