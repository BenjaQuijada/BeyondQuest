import os
import json
import sqlite3

DB_NAME = "beyondquest.db"
ARCHIVO_JSON = "evaluaciones.json"
ARCHIVO_CODIGO = "codigo_guardado.json"

def init_db():
    conn = sqlite3.connect(DB_NAME)
    cursor = conn.cursor()
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS user_data (
            user_id TEXT PRIMARY KEY,
            evaluaciones TEXT,
            codigo_guardado TEXT
        )
    ''')
    conn.commit()
    conn.close()

# Initialize DB on load
init_db()

def get_db_connection():
    return sqlite3.connect(DB_NAME)

def get_default_evaluaciones():
    if os.path.exists(ARCHIVO_JSON):
        with open(ARCHIVO_JSON, "r", encoding="utf-8") as f:
            return f.read()
    return "[]"

def get_default_codigo():
    if os.path.exists(ARCHIVO_CODIGO):
        with open(ARCHIVO_CODIGO, "r", encoding="utf-8") as f:
            return f.read()
    return "{}"

def leer_evaluaciones(user_id="default"):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('SELECT evaluaciones FROM user_data WHERE user_id = ?', (user_id,))
    row = cursor.fetchone()
    
    if row and row[0]:
        conn.close()
        return json.loads(row[0])
    
    # User does not exist in DB
    default_evals = get_default_evaluaciones()
    default_codigo = get_default_codigo()
    
    cursor.execute('INSERT INTO user_data (user_id, evaluaciones, codigo_guardado) VALUES (?, ?, ?)', (user_id, default_evals, default_codigo))
    conn.commit()
    conn.close()
    
    return json.loads(default_evals)

def guardar_evaluaciones(datos, user_id="default", user_email=""):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('SELECT 1 FROM user_data WHERE user_id = ?', (user_id,))
    if not cursor.fetchone():
        default_codigo = get_default_codigo()
        cursor.execute('INSERT INTO user_data (user_id, evaluaciones, codigo_guardado) VALUES (?, ?, ?)', (user_id, json.dumps(datos, ensure_ascii=False), default_codigo))
    else:
        cursor.execute('UPDATE user_data SET evaluaciones = ? WHERE user_id = ?', (json.dumps(datos, ensure_ascii=False), user_id))
    conn.commit()
    conn.close()
    
    # If the user is the admin, also overwrite the global JSON
    if user_email == "benjaquijada57@gmail.com":
        with open(ARCHIVO_JSON, "w", encoding="utf-8") as f:
            json.dump(datos, f, indent=4, ensure_ascii=False)

def leer_codigo_guardado(user_id="default"):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('SELECT codigo_guardado FROM user_data WHERE user_id = ?', (user_id,))
    row = cursor.fetchone()
    
    if row and row[0]:
        conn.close()
        return json.loads(row[0])
        
    # User does not exist in DB
    default_evals = get_default_evaluaciones()
    default_codigo = get_default_codigo()
    
    cursor.execute('INSERT INTO user_data (user_id, evaluaciones, codigo_guardado) VALUES (?, ?, ?)', (user_id, default_evals, default_codigo))
    conn.commit()
    conn.close()
    
    return json.loads(default_codigo)

def escribir_codigo_guardado(datos, user_id="default"):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('SELECT 1 FROM user_data WHERE user_id = ?', (user_id,))
    if not cursor.fetchone():
        default_evals = get_default_evaluaciones()
        cursor.execute('INSERT INTO user_data (user_id, evaluaciones, codigo_guardado) VALUES (?, ?, ?)', (user_id, default_evals, json.dumps(datos, ensure_ascii=False)))
    else:
        cursor.execute('UPDATE user_data SET codigo_guardado = ? WHERE user_id = ?', (json.dumps(datos, ensure_ascii=False), user_id))
    conn.commit()
    conn.close()
