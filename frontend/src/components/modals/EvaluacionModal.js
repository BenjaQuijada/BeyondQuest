import React, { useState, useEffect } from 'react';

const EvaluacionModal = ({
  modalAbierto,
  setModalAbierto,
  evaluacionAEditar,
  cursoActivo,
  cargarEvaluaciones,
  tiposDisponibles,
  usuarioActual
}) => {
  const [evaluacionEditandoId, setEvaluacionEditandoId] = useState(null);
  const [titulo, setTitulo] = useState('');
  const [tipo, setTipo] = useState('Tareas');
  const [contenidoEvaluacion, setContenidoEvaluacion] = useState('');
  const [preguntas, setPreguntas] = useState([
    { titulo: 'Pregunta 1', objetivo: '', nombre_archivo: 'main.py', soporte: [], casos_prueba: [{ input: '', output: '' }] }
  ]);
  const [mostrarPromptIA, setMostrarPromptIA] = useState(false);

  const getPromptIA = (tipoEval) => {
    let instruccionPrincipal = '';
    let pautasEspecificas = '';
    let instruccionesDiseno = '';

    if (tipoEval === 'Sets') {
      instruccionPrincipal = `Tu objetivo es transformar materiales de estudio técnicos en una evaluación interactiva de alto rigor académico bajo la estética ciberpunk galáctica de "BeyondQuest" para el tipo de evaluación "Sets".`;
      pautasEspecificas = `
- ENFOQUE DE SETS (PRÁCTICA PARA PRINCIPIANTES):
  - Las explicaciones deben ser extremadamente exhaustivas, paso a paso, asumiendo cero conocimiento previo de la materia.
  - Divide el problema conceptual en sub-pasos lógicos y explícalos de forma detallada antes del enunciado.
  - Diseña los ejercicios para guiar al alumno desde la sintaxis básica hasta la resolución del problema.`;
      
      instruccionesDiseno = `
1. ANÁLISIS DE CONCEPTOS: Identifica los pilares técnicos en el material que se proporcionará (apuntes, código, o celdas de Jupyter Notebook).
2. DENSIDAD DE EJERCICIOS: Genera un mínimo de 2 preguntas por cada concepto clave identificado.
3. CURVA DE DIFICULTAD (ESTRICTA):
   - Pregunta 1 de cada concepto: Nivel MEDIO. Enfoque en la implementación correcta y uso estándar de sintaxis.
   - Pregunta 2 (y posteriores): Nivel DIFÍCIL. Enfoque en optimización, manejo de casos de borde (edge cases), integración de múltiples estructuras o lógica avanzada.
4. CALIBRACIÓN DE TEST CASES: Cada pregunta debe contar con exactamente 10 casos de prueba creados por ti que cubran:
   - Entradas estándar.
   - Entradas vacías o nulas.
   - Valores extremos o negativos.
   - Tipos de datos variados si el problema lo permite.
5. FORMATO DE INPUT: El campo "input" DEBE ser código ejecutable (driver code) en una sola línea (o usando \\n para saltos) que llame a la función y la imprima. Ejemplo: "print(solucion([1, 2, 3]))".
6. SOPORTE MULTI-ARCHIVO: Si la pregunta requiere archivos de apoyo (ej: librerías mock, módulos de datos predefinidos, o soluciones acumulativas previas), colócalos en la lista "soporte". Además, especifica en "nombre_archivo" el nombre de archivo en el que el alumno escribirá su código (por defecto es "main.py").
7. NARRATIVA: Los enunciados deben ser profesionales, detallados y creativos, bajo una estética de ciencia ficción técnica o ciberpunk galáctico, completamente en español.`;

    } else if (tipoEval === 'Compilados') {
      instruccionPrincipal = `Tu objetivo es transformar materiales de estudio técnicos en una evaluación interactiva de alto rigor académico bajo la estética ciberpunk galáctica de "BeyondQuest" para el tipo de evaluación "Compilados".`;
      pautasEspecificas = `
- ENFOQUE DE COMPILADOS (PRÁCTICA INTENSIVA DE CONCEPTO):
  - Enfócate en un único concepto específico y avanzado del lenguaje (ej: Generadores, Decoradores, Programación Multithreading, Manejo de Archivos Binarios, etc.).
  - Los ejercicios deben desafiar al alumno a dominar todos los rincones de ese concepto específico a través de retos intensivos y rigurosos.`;
      
      instruccionesDiseno = `
1. ANÁLISIS DE CONCEPTOS: Identifica los pilares técnicos en el material que se proporcionará (apuntes, código, o celdas de Jupyter Notebook).
2. DENSIDAD DE EJERCICIOS: Genera un mínimo de 2 preguntas por cada concepto clave identificado.
3. CURVA DE DIFICULTAD (ESTRICTA):
   - Pregunta 1 de cada concepto: Nivel MEDIO. Enfoque en la implementación correcta y uso estándar de sintaxis.
   - Pregunta 2 (y posteriores): Nivel DIFÍCIL. Enfoque en optimización, manejo de casos de borde (edge cases), integración de múltiples estructuras o lógica avanzada.
4. CALIBRACIÓN DE TEST CASES: Cada pregunta debe contar con exactamente 10 casos de prueba creados por ti que cubran:
   - Entradas estándar.
   - Entradas vacías o nulas.
   - Valores extremos o negativos.
   - Tipos de datos variados si el problema lo permite.
5. FORMATO DE INPUT: El campo "input" DEBE ser código ejecutable (driver code) en una sola línea (o usando \\n para saltos) que llame a la función y la imprima. Ejemplo: "print(solucion([1, 2, 3]))".
6. SOPORTE MULTI-ARCHIVO: Si la pregunta requiere archivos de apoyo (ej: librerías mock, módulos de datos predefinidos, o soluciones acumulativas previas), colócalos en la lista "soporte". Además, especifica en "nombre_archivo" el nombre de archivo en el que el alumno escribirá su código (por defecto es "main.py").
7. NARRATIVA: Los enunciados deben ser profesionales, detallados y creativos, bajo una estética de ciencia ficción técnica o ciberpunk galáctico, completamente en español.`;

    } else if (tipoEval === 'Tareas' || tipoEval === 'Actividades') {
      instruccionPrincipal = `Tu objetivo es ADAPTAR fielmente una tarea o actividad escolar/universitaria existente en una evaluación interactiva estructurada para la plataforma "BeyondQuest". La prioridad absoluta es lograr una adaptación lo más fiel posible, de modo que al resolver la tarea en la plataforma, el alumno también complete su tarea original de forma idéntica, beneficiándose del entorno visual, el IDE y la excelente organización de la misma.`;
      pautasEspecificas = `
- ENFOQUE DE ADAPTACIÓN FIEL (SIN REQUERIR DENSIDADES, CURVAS NI NARRATIVA CIBERPUNK):
  - No apliques densidades mínimas de preguntas ni curvas de dificultad (MEDIO/DIFÍCIL) artificiales.
  - No agregues estéticas de ciencia ficción ni ciberpunk galáctico. Preserva estrictamente el tono profesional, formal y el texto del enunciado académico original.
  - Si la tarea contiene archivos de código iniciales, plantillas, datasets o bibliotecas accesorias provistas por la cátedra, colócalos exactamente en la sección "soporte" con sus nombres de archivo y códigos correspondientes para que la importación funcione correctamente en la plataforma.
  - Coloca en "nombre_archivo" el nombre exacto de la entrega oficial requerida por la universidad (ej: "tarea.py", "solucion.py", "mates.py").`;
      
      instruccionesDiseno = `
1. TRADUCCIÓN FIEL: Vuelca la descripción original, formato y restricciones al campo "objetivo" de forma clara, profesional e idéntica.
2. CRITERIO DE SEPARACIÓN POR PREGUNTAS: Las tareas y actividades traen sus propios casos de prueba (test cases) originales. Analiza estos archivos y define cómo se deben separar las preguntas de la evaluación en base a cómo se distribuyen y separan estos test cases.
3. ADAPTACIÓN DE TEST CASES ORIGINALES: Debes integrar los test cases originales que ya trae la tarea (los cuales suelen ser archivos Python provistos por el curso). Configura los casos de prueba en BeyondQuest para que ejecuten y verifiquen estas llamadas oficiales.
4. USO DE ARCHIVOS SOPORTE PARA TEST CASES ORIGINALES: Como los test cases oficiales suelen ser archivos Python complejos, puedes adaptarlos subiendo estos scripts de prueba al panel de "Archivos Soporte". Esto permite que el backend ejecute el verificador original y compruebe las aserciones oficiales de la tarea sin alterar las reglas del curso.
5. FORMATO DE INPUT: El campo "input" DEBE ser driver code ejecutable que realice las llamadas correspondientes a las pruebas oficiales de la tarea, e imprima el resultado esperado para compararlo con el "output".`;

    } else if (tipoEval === 'Interrogaciones') {
      instruccionPrincipal = `Tu objetivo es ADAPTAR de forma idéntica y con el máximo rigor académico una interrogación, certamen o examen teórico-práctico presencial existente a la plataforma interactiva "BeyondQuest". La prioridad absoluta es la fidelidad conceptual al examen presencial original.`;
      pautasEspecificas = `
- ENFOQUE DE RIGOR ACADÉMICO REAL:
  - Mantén los enunciados, restricciones conceptuales, requerimientos de complejidad algorítmica (Big O) y el nivel formal y estricto del examen original.
  - No apliques densidades mínimas de preguntas ni curvas de dificultad (MEDIO/DIFÍCIL) artificiales, ni uses estéticas de ciencia ficción, ciberpunk o narrativas inventadas.
  - Preserva el tono formal y el enunciado oficial en español.
  - Si el examen original provee diagramas, estructuras de clases base o librerías de utilidad, estructúralas y colócalas exactamente en la sección "soporte" con sus nombres de archivo correspondientes.`;
      
      instruccionesDiseno = `
1. FIDELIDAD DEL ENUNCIADO: Vuelca los enunciados oficiales de las preguntas de la interrogación en el campo "objetivo" con todas sus restricciones específicas de implementación y optimización originales.
2. CALIBRACIÓN DE TEST CASES (SI APLICA): Dado que las interrogaciones tradicionalmente se escriben en papel/PDF y no traen test cases automáticos de fábrica, DEBES diseñar y calibrar exactamente 10 casos de prueba creados por ti muy rigurosos. Estos deben asegurar la precisión del código, cubriendo entradas estándar, vacías o nulas, límites, valores extremos o negativos, y tipos de datos variados para que el juez interactivo de BeyondQuest pueda calificar la solución del estudiante.
3. FORMATO DE INPUT: El campo "input" DEBE ser código ejecutable (driver code) en una sola línea (o usando \\n para saltos) que llame a la función o clase de la interrogación y la imprima para validarla.
4. SOPORTE DE ARCHIVOS: Sube cualquier código inicial, datasets de ejemplo, o plantillas provistas por el examen a la sección de "soporte".`;
    }

    return `# ROL: Arquitecto de Contenido Educativo Senior (Especialidad BeyondQuest)
${instruccionPrincipal}

# INSTRUCCIONES ESPECÍFICAS DE "${tipoEval}":
${pautasEspecificas}

# INSTRUCCIONES DE DISEÑO:
${instruccionesDiseno}

# FORMATO DE CONTENIDO INTERACTIVO Y VISUAL (MANDATORIO PARA EL CAMPO "contenido"):
La plataforma "BeyondQuest" renderiza la sección de "contenido" con soporte avanzado de Markdown e interactividad en el cliente. DEBES estructurar la teoría o material de apoyo del curso en el campo "contenido" haciendo uso de estos 4 elementos visuales premium:

1. Celdas Ejecutables de Python WASM (Tipo Jupyter Notebook): Siempre que expliques teoría o des ejemplos de código, insértalos dentro de bloques de código interactivos con el lenguaje 'python' o 'interactive'. El estudiante podrá editarlos y ejecutarlos en vivo en el navegador. Ejemplo:
   \`\`\`python
   # Código interactivo de prueba
   def ejemplo():
       print("¡Prueba modificando este código!")
   ejemplo()
   \`\`\`

2. Bloques de Alerta Neón (Callouts): Rompe los muros de texto plano utilizando bloques de cita de Markdown (>) iniciados con tags especiales o emojis:
   - 💡 Pistas y Buenas Prácticas (Borde Cyan): Inicia el bloque con \`> [!TIP]\` o \`💡\`.
   - ⚠️ Casos Borde y Advertencias (Borde Naranja): Inicia el bloque con \`> [!WARNING]\` o \`⚠️\` (esencial para advertir sobre excepciones, TypeErrors o desbordamientos).
   - 🧪 Fundamento Científico Profundo (Borde Púrpura): Inicia el bloque con \`> [!SCIENCE]\` o \`🧪\` (ideal para notación Big O, conceptos de bajo nivel o algoritmos avanzados).

3. Toggles Colapsables de Andamiaje: Para explicaciones de alta densidad, desgloses paso a paso o respuestas explicadas que el alumno deba intentar resolver primero por su cuenta, escóndelas usando las etiquetas HTML \`<details>\` y \`<summary>\`. Ejemplo:
   <details>
   <summary>💡 Guía de Resolución Paso a Paso (Haz clic aquí para expandir)</summary>
   Aquí colocas la explicación paso a paso o la pista más detallada...
   </details>

4. Resaltado Condicional de Keywords Técnicas: Enmarca siempre las palabras clave de control o conceptos técnicos de Python (como StopIteration, try-except, yield, __iter__, __next__, lambda, raise, generator, decorator, etc.) entre acentos graves (\`palabra\`) para que el frontend les aplique de manera automática un resaltado cyan neón brillante.

# 🚨 REGLAS ESTRICTAS DE FORMATO Y ENTREGA (MANDATORIO):
1. **ENTREGA EN UN ÚNICO BLOQUE DE CÓDIGO JSON:** Debes estructurar toda tu respuesta en un ÚNICO bloque de código JSON (delimitado por \`\`\`json al inicio y \`\`\` al final).
2. **CERO EXPLICACIONES O PROSA EN EL CHAT:** NO escribas introducciones, explicaciones, aclaraciones, conclusiones ni resúmenes antes ni después del bloque JSON. La respuesta debe comenzar directamente con el bloque de código JSON y finalizar inmediatamente al cerrarlo.
3. **NO DIVIDAS EL CONTENIDO EN MÚLTIPLES BLOQUES O ARCHIVOS:** No utilices herramientas del chat (como artifacts de Claude) para separar la teoría de los ejercicios. Todo, absolutamente todo (título, contenido, preguntas, archivos de soporte y casos de prueba) debe estar unificado dentro del mismo objeto JSON de la respuesta.
4. **JSON 100% VÁLIDO PARA IMPORTACIÓN DIRECTA:** No incluyas comentarios inline (como \`//...\` o \`/*...*/\`), ya que invalidan el JSON y provocan errores de importación. Escapa correctamente todas las comillas internas (especialmente dentro de los bloques de código y test cases en Python, usando \\" para representar comillas dobles en JSON).
5. **CONTENIDO COMPLETO (SIN MARCADORES DE POSICIÓN):** No dejes enunciados a la mitad ni utilices "..." en la teoría ni en los casos de prueba. Entrega todo el material completamente desarrollado y listo para descargar e importar.

# FORMATO DE SALIDA (ESTRUCTURA DE JSON ESTRICTA):
\`\`\`json
{
  "titulo": "Nombre de la Misión o Evaluación",
  "tipo": "${tipoEval}",
  "contenido": "Breve resumen teórico (Markdown) o consideraciones generales del enunciado original.",
  "preguntas": [
    {
      "titulo": "1. Nombre del Ejercicio",
      "objetivo": "Enunciado oficial y detallado con restricciones específicas.",
      "nombre_archivo": "main.py",
      "soporte": [
        {
          "nombre": "helper.py",
          "contenido": "def mi_helper():\\n    pass"
        }
      ],
      "casos_prueba": [
        { "input": "print(funcion_objetivo(args))", "output": "resultado_esperado" }
      ]
    }
  ]
}
\`\`\`

# MATERIAL DE EVALUACIÓN ORIGINAL A PROCESAR:
[PEGA AQUÍ EL ENUNCIADO, INSTRUCCIONES, ARCHIVOS BASE O CASOS DE PRUEBA DE TU EVALUACIÓN]`;
  };

  useEffect(() => {
    if (modalAbierto) {
      if (evaluacionAEditar) {
        setEvaluacionEditandoId(evaluacionAEditar.id);
        setTitulo(evaluacionAEditar.titulo);
        setTipo(evaluacionAEditar.tipo || 'Tareas');
        setContenidoEvaluacion(evaluacionAEditar.contenido || '');
        setPreguntas((evaluacionAEditar.preguntas || []).map(p => ({
          titulo: p.titulo || '',
          objetivo: p.objetivo || '',
          nombre_archivo: p.nombre_archivo || 'main.py',
          soporte: p.soporte || [],
          casos_prueba: p.casos_prueba || [{ input: '', output: '' }]
        })));
      } else {
        setEvaluacionEditandoId(null);
        setTitulo('');
        setTipo('Tareas');
        setContenidoEvaluacion('');
        setPreguntas([{ titulo: 'Pregunta 1', objetivo: '', nombre_archivo: 'main.py', soporte: [], casos_prueba: [{ input: '', output: '' }] }]);
      }
      setMostrarPromptIA(false);
    }
  }, [modalAbierto, evaluacionAEditar]);

  if (!modalAbierto) return null;

  const agregarPregunta = () => {
    setPreguntas([...preguntas, { titulo: `Pregunta ${preguntas.length + 1}`, objetivo: '', nombre_archivo: 'main.py', soporte: [], casos_prueba: [{ input: '', output: '' }] }]);
  };

  const actualizarPregunta = (pIndex, campo, valor) => {
    const nuevas = [...preguntas];
    nuevas[pIndex][campo] = valor;
    setPreguntas(nuevas);
  };

  const eliminarPregunta = (preguntaIndex) => {
    if(!window.confirm("¿Seguro que deseas eliminar esta pregunta?")) return;
    const nuevas = [...preguntas];
    nuevas.splice(preguntaIndex, 1);
    setPreguntas(nuevas);
  };

  const agregarCasoPrueba = (preguntaIndex) => {
    const nuevas = [...preguntas];
    nuevas[preguntaIndex].casos_prueba.push({ input: "", output: "" });
    setPreguntas(nuevas);
  };

  const eliminarCasoPrueba = (preguntaIndex, casoIndex) => {
    const nuevas = [...preguntas];
    nuevas[preguntaIndex].casos_prueba.splice(casoIndex, 1);
    setPreguntas(nuevas);
  };

  const actualizarCasoPrueba = (pIndex, cIndex, campo, valor) => {
    const nuevas = [...preguntas];
    nuevas[pIndex].casos_prueba[cIndex][campo] = valor;
    setPreguntas(nuevas);
  };

  const handleImportJSON = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target.result);
        
        if (data.titulo) setTitulo(data.titulo);
        if (data.tipo && tiposDisponibles.includes(data.tipo)) setTipo(data.tipo);
        if (data.contenido) setContenidoEvaluacion(data.contenido);
        if (data.preguntas && Array.isArray(data.preguntas)) {
           const preguntasImportadas = data.preguntas.map(p => ({
              titulo: p.titulo || 'Sin título',
              objetivo: p.objetivo || '',
              nombre_archivo: p.nombre_archivo || 'main.py',
              soporte: Array.isArray(p.soporte) ? p.soporte.map(s => ({
                nombre: s.nombre || '',
                contenido: s.contenido || ''
              })) : [],
              casos_prueba: Array.isArray(p.casos_prueba) && p.casos_prueba.length > 0 ? p.casos_prueba.map(c => ({
                 input: c.input || '',
                 output: c.output || ''
              })) : [{ input: '', output: '' }]
           }));
           setPreguntas(preguntasImportadas);
        }
        
        alert("¡Evaluación importada con éxito! Revisa los datos y presiona Guardar.");
      } catch (error) {
        alert("Error al leer el archivo JSON. Asegúrate de que el formato sea correcto.");
      }
    };
    reader.readAsText(file);
    e.target.value = null;
  };

  const guardarEvaluacion = async () => {
    try {
      const baseUrl = process.env.REACT_APP_API_URL || "http://localhost:8000";
      const url = evaluacionEditandoId 
        ? `${baseUrl}/evaluaciones/${evaluacionEditandoId}`
        : `${baseUrl}/evaluaciones`;
      const method = evaluacionEditandoId ? "PUT" : "POST";

      const respuesta = await fetch(url, {
        method: method,
        headers: { 
          "Content-Type": "application/json",
          "User-Id": usuarioActual ? usuarioActual.id : 'default',
          "User-Email": usuarioActual && usuarioActual.email ? usuarioActual.email : ''
        },
        body: JSON.stringify({
          titulo: titulo,
          tipo: tipo,
          contenido: contenidoEvaluacion,
          curso_id: cursoActivo ? cursoActivo.id : 1,
          preguntas: preguntas
        })
      });
      
      if (respuesta.ok) {
        alert(evaluacionEditandoId ? "¡Evaluación actualizada!" : "¡Evaluación creada con éxito!");
        setModalAbierto(false);
        cargarEvaluaciones();
      } else {
        alert("Hubo un error al guardar en el servidor.");
      }
    } catch (error) {
      alert("Error de conexión: Asegúrate de que el backend esté corriendo.");
    }
  };

  const eliminarEvaluacion = async (id) => {
    if(!window.confirm("¿Seguro que deseas eliminar esta evaluación permanentemente?")) return;
    try {
      const apiUrl = process.env.REACT_APP_API_URL || "http://localhost:8000";
      const resp = await fetch(`${apiUrl}/evaluaciones/${id}`, { 
        method: 'DELETE',
        headers: { 
          "User-Id": usuarioActual ? usuarioActual.id : 'default',
          "User-Email": usuarioActual && usuarioActual.email ? usuarioActual.email : ''
        }
      });
      if(resp.ok) {
        cargarEvaluaciones();
        setModalAbierto(false);
      } else {
        alert("Error al eliminar la evaluación");
      }
    } catch (e) {
      alert("Error de conexión al eliminar");
    }
  };

  const copiarPrompt = () => {
    navigator.clipboard.writeText(getPromptIA(tipo));
    alert("¡Prompt copiado al portapapeles!");
  };

  return (
    <div className="modal-overlay" style={{ overflowY: 'auto', padding: '20px' }}>
      <div className="modal-contenido" style={{ maxWidth: '800px', margin: 'auto' }}>
        <div className="modal-header">
          <h2>{evaluacionEditandoId ? "Editar Evaluación" : "Crear Nueva Evaluación"}</h2>
          <button className="btn-cerrar" onClick={() => setModalAbierto(false)}>✕</button>
        </div>
        
        <div className="modal-body">
          <div style={{display: 'flex', flexDirection: 'column', alignItems: 'flex-end', marginBottom: '15px'}}>
            <div style={{display: 'flex', gap: '10px'}}>
              <button 
                onClick={() => setMostrarPromptIA(!mostrarPromptIA)} 
                style={{ background: 'transparent', border: '1px solid var(--neon-purple)', color: 'var(--neon-purple)', padding: '8px 15px', borderRadius: '5px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px' }}
              >
                ✨ Prompt para IA ({tipo})
              </button>
              <label className="btn-secundario" style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                 📥 Importar Evaluación (JSON)
                 <input type="file" accept=".json" style={{ display: 'none' }} onChange={handleImportJSON} />
              </label>
            </div>
            {mostrarPromptIA && (
              <div style={{ marginTop: '10px', background: 'rgba(0,0,0,0.4)', border: '1px solid #333', padding: '15px', borderRadius: '5px', width: '100%', fontSize: '0.9rem', color: 'var(--text-muted)', textAlign: 'left' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <p style={{ margin: 0, color: 'var(--text-main)', fontWeight: 'bold' }}>Copia este prompt en tu IA favorita (ej. ChatGPT, Claude):</p>
                  <button onClick={copiarPrompt} className="btn-secundario" style={{ padding: '5px 10px', fontSize: '0.8rem' }}>
                    📋 Copiar Prompt
                  </button>
                </div>
                <pre style={{ margin: 0, overflowX: 'auto', background: '#1e1e1e', padding: '10px', borderRadius: '5px', whiteSpace: 'pre-wrap' }}>
{getPromptIA(tipo)}
                </pre>
              </div>
            )}
          </div>
          <div style={{display: 'flex', gap: '20px'}}>
            <div className="form-group" style={{ flex: 1 }}>
              <label>Tipo de Evaluación</label>
              <select 
                className="input-neon" 
                value={tipo} 
                onChange={(e) => setTipo(e.target.value)}
                style={{ backgroundColor: '#161824', color: 'white' }}
              >
                {tiposDisponibles.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group" style={{ flex: 2 }}>
              <label>Título de la Evaluación</label>
              <input type="text" className="input-neon" placeholder="Ej: Tarea 2 - Ciclos y Funciones" 
                     value={titulo} onChange={(e) => setTitulo(e.target.value)} />
            </div>
          </div>
          
          <div className="form-group" style={{ marginTop: '20px' }}>
            <label>Contenidos (Material de apoyo)</label>
            <textarea 
              className="textarea-neon" 
              rows="4" 
              placeholder="Escribe aquí las definiciones, fórmulas, o cualquier material de estudio útil para esta evaluación..."
              value={contenidoEvaluacion} 
              onChange={(e) => setContenidoEvaluacion(e.target.value)}
            ></textarea>
          </div>
          
          <hr style={{ borderColor: '#333', margin: '30px 0' }}/>
          
          <div className="preguntas-section">
            <h3 style={{color: 'var(--neon-purple)', marginBottom: '15px'}}>Preguntas ({preguntas.length})</h3>
            
            {preguntas.map((pregunta, pIndex) => (
              <div key={pIndex} style={{ background: 'rgba(255,255,255,0.02)', padding: '20px', borderRadius: '10px', marginBottom: '20px', border: '1px solid #333' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                  <label style={{ margin: 0, fontWeight: 'bold', color: 'var(--text-main)' }}>Pregunta {pIndex + 1}</label>
                  <button onClick={() => eliminarPregunta(pIndex)} style={{ background: 'transparent', border: 'none', color: '#e74c3c', cursor: 'pointer', fontWeight: 'bold' }}>🗑 Eliminar Pregunta</button>
                </div>
                
                <div className="form-group">
                  <label>Título</label>
                  <input type="text" className="input-neon" value={pregunta.titulo} onChange={(e) => actualizarPregunta(pIndex, 'titulo', e.target.value)} />
                </div>
                
                <div className="form-group">
                  <label>Enunciado / Objetivo</label>
                  <textarea className="textarea-neon" rows="3" value={pregunta.objetivo} onChange={(e) => actualizarPregunta(pIndex, 'objetivo', e.target.value)}></textarea>
                </div>

                <div className="form-group" style={{ marginTop: '10px' }}>
                  <label>Nombre del Archivo de Solución (para el alumno)</label>
                  <input 
                    type="text" 
                    className="input-neon" 
                    placeholder="Ej: main.py" 
                    value={pregunta.nombre_archivo || 'main.py'} 
                    onChange={(e) => actualizarPregunta(pIndex, 'nombre_archivo', e.target.value)} 
                    style={{ fontFamily: 'monospace' }}
                  />
                </div>

                <div style={{ marginTop: '15px', background: 'rgba(0, 0, 0, 0.2)', padding: '15px', borderRadius: '5px', border: '1px solid #333' }}>
                  <h4 style={{ color: 'var(--neon-blue)', marginBottom: '10px', fontSize: '0.9rem' }}>Archivos Soporte (Solo lectura para el alumno)</h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {(pregunta.soporte || []).map((file, fIndex) => (
                      <div key={fIndex} style={{ background: 'rgba(255,255,255,0.01)', padding: '10px', borderRadius: '5px', border: '1px solid #222' }}>
                        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '8px' }}>
                          <input 
                            type="text" 
                            className="input-neon" 
                            placeholder="Ej: biblioteca.py" 
                            value={file.nombre} 
                            onChange={(e) => {
                              const nuevoSoporte = [...(pregunta.soporte || [])];
                              nuevoSoporte[fIndex].nombre = e.target.value;
                              actualizarPregunta(pIndex, 'soporte', nuevoSoporte);
                            }}
                            style={{ flex: 1, padding: '5px', fontSize: '0.85rem', fontFamily: 'monospace' }}
                          />
                          <button 
                            onClick={() => {
                              const nuevoSoporte = (pregunta.soporte || []).filter((_, i) => i !== fIndex);
                              actualizarPregunta(pIndex, 'soporte', nuevoSoporte);
                            }} 
                            style={{ background: 'transparent', border: 'none', color: '#e74c3c', cursor: 'pointer', fontSize: '0.85rem' }}
                          >
                            🗑 Eliminar
                          </button>
                        </div>
                        <textarea 
                          className="textarea-neon" 
                          rows="3" 
                          placeholder="Contenido del archivo soporte..." 
                          value={file.contenido} 
                          onChange={(e) => {
                            const nuevoSoporte = [...(pregunta.soporte || [])];
                            nuevoSoporte[fIndex].contenido = e.target.value;
                            actualizarPregunta(pIndex, 'soporte', nuevoSoporte);
                          }}
                          style={{ fontFamily: 'monospace', fontSize: '0.85rem', resize: 'vertical' }}
                        ></textarea>
                      </div>
                    ))}
                  </div>
                  <button 
                    className="btn-secundario" 
                    style={{ fontSize: '0.75rem', padding: '4px 8px', marginTop: '8px' }} 
                    onClick={() => {
                      const nuevoSoporte = [...(pregunta.soporte || []), { nombre: '', contenido: '' }];
                      actualizarPregunta(pIndex, 'soporte', nuevoSoporte);
                    }}
                  >
                    + Añadir Archivo Soporte
                  </button>
                </div>
                
                <div className="casos-prueba-section" style={{ marginTop: '15px', background: 'rgba(0,0,0,0.3)', padding: '15px', borderRadius: '5px' }}>
                  <h4 style={{marginBottom: '10px', color: '#8b8d98'}}>Casos de Prueba</h4>
                  {pregunta.casos_prueba.map((caso, cIndex) => (
                    <div key={cIndex} className="caso-prueba-row" style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '10px' }}>
                      <div className="form-group" style={{ flex: 1, margin: 0 }}>
                        <textarea className="textarea-neon" rows="2" placeholder="Código de Prueba (Input)" value={caso.input} onChange={(e) => actualizarCasoPrueba(pIndex, cIndex, 'input', e.target.value)} style={{ fontFamily: 'monospace', resize: 'vertical' }}></textarea>
                      </div>
                      <div className="form-group" style={{ flex: 1, margin: 0 }}>
                        <textarea className="textarea-neon" rows="2" placeholder="Output Esperado" value={caso.output} onChange={(e) => actualizarCasoPrueba(pIndex, cIndex, 'output', e.target.value)} style={{ fontFamily: 'monospace', resize: 'vertical' }}></textarea>
                      </div>
                      <button onClick={() => eliminarCasoPrueba(pIndex, cIndex)} style={{ background: 'transparent', border: 'none', color: '#e74c3c', cursor: 'pointer', fontSize: '1.2rem', padding: '0 5px' }} title="Eliminar Caso">✕</button>
                    </div>
                  ))}
                  <button className="btn-secundario" style={{ fontSize: '0.8rem', padding: '5px 10px' }} onClick={() => agregarCasoPrueba(pIndex)}>+ Añadir Caso a esta Pregunta</button>
                </div>
              </div>
            ))}
            
            <button className="btn-secundario" onClick={agregarPregunta} style={{ width: '100%' }}>+ Añadir Nueva Pregunta</button>
          </div>
        </div>
        
        <div className="modal-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            {evaluacionEditandoId && (
              <button 
                onClick={() => eliminarEvaluacion(evaluacionEditandoId)} 
                style={{ background: 'transparent', border: '1px solid #e74c3c', color: '#e74c3c', padding: '8px 15px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}
              >
                🗑 Eliminar Evaluación
              </button>
            )}
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button className="btn-secundario" onClick={() => setModalAbierto(false)}>Cancelar</button>
            <button className="btn-crear" onClick={guardarEvaluacion}>Guardar Evaluación</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EvaluacionModal;
