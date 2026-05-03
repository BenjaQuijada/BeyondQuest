from fastapi import APIRouter
from models import Evaluacion
from database import leer_evaluaciones, guardar_evaluaciones

router = APIRouter(
    prefix="/evaluaciones",
    tags=["evaluaciones"]
)


@router.get("")
def obtener_evaluaciones():
    """Devuelve la lista de todas las evaluaciones guardadas."""
    return leer_evaluaciones()


@router.post("")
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
        "contenido": evaluacion.contenido,
        "curso_id": evaluacion.curso_id,
        "preguntas": preguntas_con_id
    }
    
    evaluaciones.append(nueva_eval)
    guardar_evaluaciones(evaluaciones)
    
    return {"status": "creado", "mensaje": "Evaluación guardada exitosamente", "evaluacion": nueva_eval}


@router.put("/{eval_id}")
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
            evaluaciones[i]["contenido"] = evaluacion.contenido
            evaluaciones[i]["curso_id"] = evaluacion.curso_id
            evaluaciones[i]["preguntas"] = preguntas_con_id
            
            guardar_evaluaciones(evaluaciones)
            return {"status": "editado", "evaluacion": evaluaciones[i]}
            
    return {"status": "error", "mensaje": "Evaluación no encontrada"}


@router.delete("/{eval_id}")
def eliminar_evaluacion(eval_id: int):
    evaluaciones = leer_evaluaciones()
    nuevas_evaluaciones = [e for e in evaluaciones if e["id"] != eval_id]
    
    if len(nuevas_evaluaciones) == len(evaluaciones):
        return {"status": "error", "mensaje": "Evaluación no encontrada"}
        
    guardar_evaluaciones(nuevas_evaluaciones)
    return {"status": "eliminado", "mensaje": "Evaluación eliminada exitosamente"}
