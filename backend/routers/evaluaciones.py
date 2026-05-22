import sys
import os

# Asegurar que la carpeta backend esté en el path de Python
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from fastapi import APIRouter, Header
from models import Evaluacion
from database import leer_evaluaciones, guardar_evaluaciones

router = APIRouter(
    prefix="/evaluaciones",
    tags=["evaluaciones"]
)


@router.get("")
def obtener_evaluaciones(user_id: str = Header(default="default", alias="User-Id")):
    """Devuelve la lista de todas las evaluaciones guardadas del usuario."""
    return leer_evaluaciones(user_id)


@router.post("")
def crear_evaluacion(evaluacion: Evaluacion, user_id: str = Header(default="default", alias="User-Id"), user_email: str = Header(default="", alias="User-Email")):
    """Guarda una nueva evaluación en la base de datos del usuario."""
    evaluaciones = leer_evaluaciones(user_id)
    
    nuevo_id = max([e.get("id", 0) for e in evaluaciones], default=0) + 1
    
    preguntas_con_id = []
    for i, p in enumerate(evaluacion.preguntas):
        soporte_list = []
        if p.soporte:
            soporte_list = [{"nombre": s.nombre, "contenido": s.contenido} for s in p.soporte]
        preguntas_con_id.append({
            "id": i + 1,
            "titulo": p.titulo,
            "objetivo": p.objetivo,
            "nombre_archivo": p.nombre_archivo or "main.py",
            "soporte": soporte_list,
            "casos_prueba": [{"input": c.input, "output": c.output} for c in p.casos_prueba]
        })
    
    nueva_eval = {
        "id": nuevo_id,
        "titulo": evaluacion.titulo,
        "tipo": evaluacion.tipo,
        "contenido": evaluacion.contenido,
        "curso_id": evaluacion.curso_id,
        "preguntas": preguntas_con_id
    }
    
    evaluaciones.append(nueva_eval)
    guardar_evaluaciones(evaluaciones, user_id, user_email)
    
    return {"status": "creado", "mensaje": "Evaluación guardada exitosamente", "evaluacion": nueva_eval}


@router.put("/{eval_id}")
def editar_evaluacion(eval_id: int, evaluacion: Evaluacion, user_id: str = Header(default="default", alias="User-Id"), user_email: str = Header(default="", alias="User-Email")):
    evaluaciones = leer_evaluaciones(user_id)
    for i, e in enumerate(evaluaciones):
        if e["id"] == eval_id:
            preguntas_con_id = []
            for j, p in enumerate(evaluacion.preguntas):
                soporte_list = []
                if p.soporte:
                    soporte_list = [{"nombre": s.nombre, "contenido": s.contenido} for s in p.soporte]
                preguntas_con_id.append({
                    "id": j + 1,
                    "titulo": p.titulo,
                    "objetivo": p.objetivo,
                    "nombre_archivo": p.nombre_archivo or "main.py",
                    "soporte": soporte_list,
                    "casos_prueba": [{"input": c.input, "output": c.output} for c in p.casos_prueba]
                })
            
            evaluaciones[i]["titulo"] = evaluacion.titulo
            evaluaciones[i]["tipo"] = evaluacion.tipo
            evaluaciones[i]["contenido"] = evaluacion.contenido
            evaluaciones[i]["curso_id"] = evaluacion.curso_id
            evaluaciones[i]["preguntas"] = preguntas_con_id
            
            guardar_evaluaciones(evaluaciones, user_id, user_email)
            return {"status": "editado", "evaluacion": evaluaciones[i]}
            
    return {"status": "error", "mensaje": "Evaluación no encontrada"}



@router.delete("/{eval_id}")
def eliminar_evaluacion(eval_id: int, user_id: str = Header(default="default", alias="User-Id"), user_email: str = Header(default="", alias="User-Email")):
    evaluaciones = leer_evaluaciones(user_id)
    nuevas_evaluaciones = [e for e in evaluaciones if e["id"] != eval_id]
    
    if len(nuevas_evaluaciones) == len(evaluaciones):
        return {"status": "error", "mensaje": "Evaluación no encontrada"}
        
    guardar_evaluaciones(nuevas_evaluaciones, user_id, user_email)
    return {"status": "eliminado", "mensaje": "Evaluación eliminada exitosamente"}
