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
    let pautasEspecificas = '';
    
    if (tipoEval === 'Sets') {
      pautasEspecificas = `
- ENFOQUE DE SETS (PRÁCTICA PARA PRINCIPIANTES):
  - Las explicaciones deben ser extremadamente exhaustivas, paso a paso, asumiendo cero conocimiento previo de la materia.
  - Divide el problema conceptual en sub-pasos lógicos y explícalos de forma detallada antes del enunciado.
  - Diseña los ejercicios para guiar al alumno desde la sintaxis básica hasta la resolución del problema.`;
    } else if (tipoEval === 'Tareas' || tipoEval === 'Actividades') {
      pautasEspecificas = `
- ENFOQUE DE TAREAS / ACTIVIDADES (ACUMULATIVO Y MULTI-ARCHIVO):
  - Diseña las preguntas de manera que se complementen o dependan secuencialmente unas de otras.
  - Para preguntas que requieran importar funciones resueltas en otras preguntas, instruye al generador de IA a incluir esas dependencias ya resueltas en la sección de "soporte".
  - Ejemplo: Si la Pregunta 2 requiere código de la Pregunta 1, la Pregunta 2 debe incluir un archivo en "soporte" con la solución correcta a la Pregunta 1 (ej: "solucion_p1.py") para que el estudiante pueda hacer "from solucion_p1 import ..." sin problemas.
  - Recuerda incluir los campos "nombre_archivo" (ej: "main.py") y "soporte" (lista de objetos con "nombre" y "contenido") para estructurar las dependencias.`;
    } else if (tipoEval === 'Compilados') {
      pautasEspecificas = `
- ENFOQUE DE COMPILADOS (PRÁCTICA INTENSIVA DE CONCEPTO):
  - Enfócate en un único concepto específico y avanzado del lenguaje (ej: Generadores, Decoradores, Programación Multithreading, Manejo de Archivos Binarios, etc.).
  - Los ejercicios deben desafiar al alumno a dominar todos los rincones de ese concepto específico a través de retos intensivos y rigurosos.`;
    } else if (tipoEval === 'Interrogaciones') {
      pautasEspecificas = `
- ENFOQUE DE INTERROGACIONES (EVALUACIONES TEÓRICO-PRÁCTICAS DE ALTO RIGOR):
  - Adapta la evaluación a un nivel conceptual severo, equivalente a una prueba o examen presencial de cátedra universitaria.
  - Los desafíos deben exigir el análisis abstracto de estructuras complejas, optimizaciones de tiempo de ejecución (Big O) y manejo perfecto de casos extremos de manera rigurosa.`;
    } else {
      pautasEspecificas = `
- ENFOQUE GENERAL:
  - Mantén un equilibrio práctico y teórico que incentive al estudiante a resolver los problemas de manera óptima.`;
    }

    return `# ROL: Arquitecto de Contenido Educativo Senior (Especialidad BeyondQuest)
Tu objetivo es transformar materiales de estudio técnicos en una evaluación interactiva de alto rigor académico bajo la estética ciberpunk galáctica de "BeyondQuest" para el tipo de evaluación "${tipoEval}".

# INSTRUCCIONES ESPECÍFICAS DE "${tipoEval}":
${pautasEspecificas}

# INSTRUCCIONES DE DISEÑO GENERAL:
1. ANÁLISIS DE CONCEPTOS: Identifica los pilares técnicos en el material que se proporcionará (apuntes, código, o celdas de Jupyter Notebook).
2. DENSIDAD DE EJERCICIOS: Genera un mínimo de 2 preguntas por cada concepto clave identificado.
3. CURVA DE DIFICULTAD (ESTRICTA):
   - Pregunta 1 de cada concepto: Nivel MEDIO. Enfoque en la implementación correcta y uso estándar de sintaxis.
   - Pregunta 2 (y posteriores): Nivel DIFÍCIL. Enfoque en optimización, manejo de casos de borde (edge cases), integración de múltiples estructuras o lógica avanzada.
4. CALIBRACIÓN DE TEST CASES: Cada pregunta debe contar con exactamente 10 casos de prueba que cubran:
   - Entradas estándar.
   - Entradas vacías o nulas.
   - Valores extremos o negativos.
   - Tipos de datos variados si el problema lo permite.
5. FORMATO DE INPUT: El campo "input" DEBE ser código ejecutable (driver code) en una sola línea (o usando \\n para saltos) que llame a la función y la imprima. Ejemplo: "print(solucion([1, 2, 3]))".
6. SOPORTE MULTI-ARCHIVO: Si la pregunta requiere archivos de apoyo (ej: librerías mock, módulos de datos predefinidos, o soluciones acumulativas previas), colócalos en la lista "soporte". Además, especifica en "nombre_archivo" el nombre de archivo en el que el alumno escribirá su código (por defecto es "main.py").
7. NARRATIVA: Los enunciados deben ser profesionales, detallados y creadivos, bajo una estética de ciencia ficción técnica o ciberpunk galáctico, completamente en español.

# FORMATO DE SALIDA (JSON ESTRICTO):
Debes responder ÚNICAMENTE con un objeto JSON válido. No incluyas explicaciones adicionales fuera del JSON.

{
  "titulo": "Nombre de la Misión",
  "tipo": "${tipoEval}",
  "contenido": "Breve resumen teórico (Markdown) con los conceptos clave, reglas de oro y tips de eficiencia.",
  "preguntas": [
    {
      "titulo": "1. Nombre del Desafío",
      "objetivo": "Enunciado inmersivo y detallado con las restricciones técnicas específicas.",
      "nombre_archivo": "main.py", // Nombre de archivo de solución para el alumno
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

# MATERIAL DE ESTUDIO A PROCESAR:
[PEGA AQUÍ EL CONTENIDO DE TUS ARCHIVOS O APUNTES]`;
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
