import os
import json

ARCHIVO_JSON = "evaluaciones.json"
ARCHIVO_CODIGO = "codigo_guardado.json"

def leer_evaluaciones():
    if not os.path.exists(ARCHIVO_JSON):
        return []
    with open(ARCHIVO_JSON, "r", encoding="utf-8") as f:
        return json.load(f)


def guardar_evaluaciones(datos):
    with open(ARCHIVO_JSON, "w", encoding="utf-8") as f:
        json.dump(datos, f, indent=4, ensure_ascii=False)

def leer_codigo_guardado():
    if not os.path.exists(ARCHIVO_CODIGO):
        return {}
    with open(ARCHIVO_CODIGO, "r", encoding="utf-8") as f:
        return json.load(f)


def escribir_codigo_guardado(datos):
    with open(ARCHIVO_CODIGO, "w", encoding="utf-8") as f:
        json.dump(datos, f, indent=4, ensure_ascii=False)
