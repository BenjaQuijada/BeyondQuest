import tempfile
import subprocess
import datetime
import time
import sys
import os

# Asegurar que la carpeta backend esté en el path de Python
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from fastapi import APIRouter, Header
from models import EnvioEjercicio, CodigoGuardar, EnvioPersonalizado
from database import leer_evaluaciones, leer_codigo_guardado, escribir_codigo_guardado

def normalizar_salida(texto: str) -> str:
    if not texto: return ""
    # Reemplazar retornos de carro, quitar espacios al final de cada línea y unir con \n
    lineas = [linea.rstrip() for linea in texto.replace('\r', '').split('\n')]
    # Quitar líneas vacías al principio y al final
    return '\n'.join(lineas).strip()


router = APIRouter(tags=["ejecucion"])


@router.post("/ejecutar")
def ejecutar_codigo(envio: EnvioEjercicio, user_id: str = Header(default="default", alias="User-Id")):
    if envio.lenguaje.lower() != "python":
        return {"status": "error", "mensaje": "Solo soporta Python."}
        
    evaluaciones = leer_evaluaciones(user_id)
    evaluacion = next((e for e in evaluaciones if e["id"] == envio.id_evaluacion), None)
    
    if evaluacion:
        pregunta = next((p for p in evaluacion.get("preguntas", []) if p["id"] == envio.id_pregunta), None)
    else:
        pregunta = None

    soporte_files = pregunta.get("soporte", []) if pregunta else []
    nombre_archivo = (pregunta.get("nombre_archivo", "main.py") or "main.py") if pregunta else "main.py"
    nombre_archivo_sin_ext = os.path.splitext(nombre_archivo)[0]
    
    if not pregunta or not pregunta.get("casos_prueba"):
        try:
            inicio = time.time()
            with tempfile.TemporaryDirectory() as temp_dir:
                # Escribir soporte
                for sf in soporte_files:
                    s_nombre = sf.get("nombre")
                    s_contenido = sf.get("contenido", "")
                    if s_nombre:
                        s_nombre_safe = os.path.basename(s_nombre)
                        path_sf = os.path.join(temp_dir, s_nombre_safe)
                        with open(path_sf, "w", encoding="utf-8") as f:
                            f.write(s_contenido)
                
                # Escribir código del estudiante
                nombre_archivo_safe = os.path.basename(nombre_archivo)
                path_codigo_estudiante = os.path.join(temp_dir, nombre_archivo_safe)
                with open(path_codigo_estudiante, "w", encoding="utf-8") as f:
                    f.write(envio.codigo)
                
                if nombre_archivo != "main.py":
                    codigo_a_ejecutar = f"from {nombre_archivo_sin_ext} import *\n"
                else:
                    codigo_a_ejecutar = envio.codigo
                
                resultado = subprocess.run(
                    ["python", "-c", codigo_a_ejecutar], 
                    capture_output=True, text=True, timeout=5,
                    cwd=temp_dir
                )
            
            fin = time.time()
            duracion_ms = round((fin - inicio) * 1000, 2)
            
            if resultado.returncode == 0:
                salida = resultado.stdout
                if not salida:
                    salida = f"[Ejecutado sin salida en {duracion_ms}ms]"
                return {"status": "completado", "salida": salida, "errores": ""}
            else:
                return {"status": "error_codigo", "salida": resultado.stdout, "errores": resultado.stderr}
        except subprocess.TimeoutExpired:
            return {"status": "error", "mensaje": "Tiempo excedido en la ejecución."}
        except Exception as e:
            return {"status": "error", "mensaje": str(e)}

    resultados_tests = []
    tests_pasados = 0
    casos = pregunta["casos_prueba"]
    
    for idx, caso in enumerate(casos):
        input_data = caso.get("input", "").replace("\\n", "\n")
        output_esperado = normalizar_salida(caso.get("output", ""))
        
        try:
            inicio = time.time()
            
            with tempfile.TemporaryDirectory() as temp_dir:
                # Escribir archivos soporte
                for sf in soporte_files:
                    s_nombre = sf.get("nombre")
                    s_contenido = sf.get("contenido", "")
                    if s_nombre:
                        s_nombre_safe = os.path.basename(s_nombre)
                        path_sf = os.path.join(temp_dir, s_nombre_safe)
                        with open(path_sf, "w", encoding="utf-8") as f:
                            f.write(s_contenido)
                
                # Escribir código del estudiante
                nombre_archivo_safe = os.path.basename(nombre_archivo)
                path_codigo_estudiante = os.path.join(temp_dir, nombre_archivo_safe)
                with open(path_codigo_estudiante, "w", encoding="utf-8") as f:
                    f.write(envio.codigo)
                
                # Inyección automática de importación si no es main.py
                if nombre_archivo != "main.py":
                    codigo_a_ejecutar = f"from {nombre_archivo_sin_ext} import *\n\n{input_data}"
                else:
                    codigo_a_ejecutar = f"{envio.codigo}\n\n{input_data}"
                
                resultado = subprocess.run(
                    ["python", "-c", codigo_a_ejecutar],
                    input=input_data,
                    capture_output=True,
                    text=True,
                    timeout=1.0,
                    cwd=temp_dir
                )
            
            fin = time.time()
            duracion_ms = round((fin - inicio) * 1000, 2)
            output_obtenido = normalizar_salida(resultado.stdout)
            
            if resultado.returncode != 0:
                resultados_tests.append({
                    "test": idx + 1,
                    "estado": "error",
                    "error": resultado.stderr.strip(),
                    "duracion": duracion_ms
                })
            elif output_obtenido == output_esperado:
                tests_pasados += 1
                resultados_tests.append({
                    "test": idx + 1,
                    "estado": "pasado",
                    "duracion": duracion_ms
                })
            else:
                resultados_tests.append({
                    "test": idx + 1,
                    "estado": "fallado",
                    "esperado": output_esperado,
                    "obtenido": output_obtenido,
                    "duracion": duracion_ms
                })
                
        except subprocess.TimeoutExpired:
            resultados_tests.append({
                "test": idx + 1,
                "estado": "timeout"
            })
            break # Abort early to prevent waiting for all subsequent cases
            
    aprobado = tests_pasados == len(casos)
    
    salida_consola = f"--- RESULTADOS DE EVALUACIÓN ---\nTests Pasados: {tests_pasados}/{len(casos)}\n\n"
    for r in resultados_tests:
        tiempo = f"({r.get('duracion', 0)}ms)" if 'duracion' in r else ""
        if r["estado"] == "pasado":
            salida_consola += f"✅ Test {r['test']}: OK {tiempo}\n"
        elif r["estado"] == "fallado":
            salida_consola += f"❌ Test {r['test']}: Falló\n   Esperado: {r['esperado']}\n   Obtenido: {r['obtenido']}\n"
        elif r["estado"] == "error":
            salida_consola += f"⚠️ Test {r['test']}: Error de ejecución\n   {r['error']}\n"
        elif r["estado"] == "timeout":
            salida_consola += f"⏳ Test {r['test']}: Timeout (Tardó más de 1 segundo)\n"
            
    if aprobado:
        salida_consola += "\n🎉 ¡Felicidades! Todos los casos de prueba pasaron."
        
    return {
        "status": "completado",
        "salida": salida_consola,
        "errores": "",
        "resultados_tests": resultados_tests
    }


@router.post("/guardar_codigo")
def guardar_codigo(datos: CodigoGuardar, user_id: str = Header(default="default", alias="User-Id")):
    historial = leer_codigo_guardado(user_id)
    key = f"{datos.id_evaluacion}-{datos.id_pregunta}"
    
    if key not in historial:
        historial[key] = []
        
    ahora = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    historial[key].append({
        "fecha": ahora,
        "codigo": datos.codigo,
        "resultados_tests": datos.resultados_tests
    })
    
    if len(historial[key]) > 10:
        historial[key] = historial[key][-10:]
    
    escribir_codigo_guardado(historial, user_id)
    return {"status": "guardado", "mensaje": "Código guardado exitosamente."}


@router.get("/codigo_guardado/{id_evaluacion}/{id_pregunta}")
def obtener_codigo_guardado(id_evaluacion: int, id_pregunta: int, user_id: str = Header(default="default", alias="User-Id")):
    historial = leer_codigo_guardado(user_id)
    key = f"{id_evaluacion}-{id_pregunta}"
    return historial.get(key, [])


@router.get("/codigo_guardado/todos")
def obtener_todos_codigos_guardados(user_id: str = Header(default="default", alias="User-Id")):
    historial = leer_codigo_guardado(user_id)
    res = {}
    for key, entregas in historial.items():
        if entregas:
            res[key] = entregas[-1] # Solo la última entrega
    return res


@router.post("/ejecutar_personalizado")
def ejecutar_personalizado(envio: EnvioPersonalizado, user_id: str = Header(default="default", alias="User-Id")):
    try:
        input_texto = envio.input_data.replace("\\n", "\n")
        
        # Cargar soporte y nombre_archivo si se especifican los IDs
        soporte_files = []
        nombre_archivo = "main.py"
        
        if envio.id_evaluacion is not None and envio.id_pregunta is not None:
            evaluaciones = leer_evaluaciones(user_id)
            evaluacion = next((e for e in evaluaciones if e["id"] == envio.id_evaluacion), None)
            if evaluacion:
                pregunta = next((p for p in evaluacion.get("preguntas", []) if p["id"] == envio.id_pregunta), None)
                if pregunta:
                    soporte_files = pregunta.get("soporte", [])
                    nombre_archivo = pregunta.get("nombre_archivo", "main.py") or "main.py"
        
        nombre_archivo_sin_ext = os.path.splitext(nombre_archivo)[0]
        inicio = time.time()
        
        with tempfile.TemporaryDirectory() as temp_dir:
            # Escribir soporte
            for sf in soporte_files:
                s_nombre = sf.get("nombre")
                s_contenido = sf.get("contenido", "")
                if s_nombre:
                    s_nombre_safe = os.path.basename(s_nombre)
                    path_sf = os.path.join(temp_dir, s_nombre_safe)
                    with open(path_sf, "w", encoding="utf-8") as f:
                        f.write(s_contenido)
            
            # Escribir código del estudiante
            nombre_archivo_safe = os.path.basename(nombre_archivo)
            path_codigo_estudiante = os.path.join(temp_dir, nombre_archivo_safe)
            with open(path_codigo_estudiante, "w", encoding="utf-8") as f:
                f.write(envio.codigo)
            
            # Inyección automática de importación si no es main.py
            if nombre_archivo != "main.py":
                codigo_a_ejecutar = f"from {nombre_archivo_sin_ext} import *\n\n{input_texto}"
            else:
                codigo_a_ejecutar = f"{envio.codigo}\n\n{input_texto}"
            
            resultado = subprocess.run(
                ["python", "-c", codigo_a_ejecutar],
                input=input_texto,
                capture_output=True,
                text=True,
                timeout=5.0,
                cwd=temp_dir
            )
            
        fin = time.time()
        duracion_ms = round((fin - inicio) * 1000, 2)
        
        if resultado.returncode == 0:
            salida = resultado.stdout
            if not salida:
                salida = f"[Ejecutado sin salida en {duracion_ms}ms]"
            return {"status": "completado", "salida": salida, "errores": ""}
        else:
            return {"status": "error_codigo", "salida": resultado.stdout, "errores": resultado.stderr}
    except subprocess.TimeoutExpired:
        return {"status": "error", "mensaje": "Tiempo excedido en la ejecución."}
    except Exception as e:
        return {"status": "error", "mensaje": str(e)}

