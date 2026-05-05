import React, { useState, useEffect } from 'react';

const EvaluacionModal = ({
  modalAbierto,
  setModalAbierto,
  evaluacionAEditar,
  cursoActivo,
  cargarEvaluaciones,
  tiposDisponibles
}) => {
  const [evaluacionEditandoId, setEvaluacionEditandoId] = useState(null);
  const [titulo, setTitulo] = useState('');
  const [tipo, setTipo] = useState('Tareas');
  const [contenidoEvaluacion, setContenidoEvaluacion] = useState('');
  const [preguntas, setPreguntas] = useState([
    { titulo: 'Pregunta 1', objetivo: '', casos_prueba: [{ input: '', output: '' }] }
  ]);
  const [mostrarFormatoJSON, setMostrarFormatoJSON] = useState(false);
  const [generandoIA, setGenerandoIA] = useState(false);
  const [progresoGeneracion, setProgresoGeneracion] = useState(0);

  useEffect(() => {
    if (modalAbierto) {
      if (evaluacionAEditar) {
        setEvaluacionEditandoId(evaluacionAEditar.id);
        setTitulo(evaluacionAEditar.titulo);
        setTipo(evaluacionAEditar.tipo || 'Tareas');
        setContenidoEvaluacion(evaluacionAEditar.contenido || '');
        setPreguntas(evaluacionAEditar.preguntas || []);
      } else {
        setEvaluacionEditandoId(null);
        setTitulo('');
        setTipo('Tareas');
        setContenidoEvaluacion('');
        setPreguntas([{ titulo: 'Pregunta 1', objetivo: '', casos_prueba: [{ input: '', output: '' }] }]);
      }
      setMostrarFormatoJSON(false);
    }
  }, [modalAbierto, evaluacionAEditar]);

  if (!modalAbierto) return null;

  const agregarPregunta = () => {
    setPreguntas([...preguntas, { titulo: `Pregunta ${preguntas.length + 1}`, objetivo: '', casos_prueba: [{ input: '', output: '' }] }]);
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

  const handleGenerarConIA = async (e) => {
    const files = Array.from(e.target.files);
    if (!files || files.length === 0) return;

    setGenerandoIA(true);
    setProgresoGeneracion(0);
    
    const progressInterval = setInterval(() => {
      setProgresoGeneracion((prev) => {
        if (prev >= 95) return 95;
        return prev + Math.floor(Math.random() * 5) + 1;
      });
    }, 500);

    let textoMaterial = "";

    try {
      // Leemos todos los archivos seleccionados o los de la carpeta
      for (const file of files) {
        // Ignorar archivos que no son de texto si es posible, o intentar leerlos
        if (!file.name.match(/\.(png|jpg|jpeg|gif|pdf|zip|exe|dll|so|dylib|bin)$/i)) {
            const text = await file.text();
            const nombrePath = file.webkitRelativePath || file.name;
            textoMaterial += `\n\n--- Archivo: ${nombrePath} ---\n${text}`;
        }
      }

      if (!textoMaterial.trim()) {
          alert("No se encontraron archivos de texto legibles.");
          clearInterval(progressInterval);
          setGenerandoIA(false);
          setProgresoGeneracion(0);
          e.target.value = null;
          return;
      }

      const response = await fetch("http://127.0.0.1:8000/generar-evaluacion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ texto: textoMaterial, tipo: tipo })
      });
      
      if (response.ok) {
        clearInterval(progressInterval);
        setProgresoGeneracion(100);
        const data = await response.json();
        if (data.titulo) setTitulo(data.titulo);
        if (data.tipo && tiposDisponibles.includes(data.tipo)) setTipo(data.tipo);
        if (data.contenido) setContenidoEvaluacion(data.contenido);
        if (data.preguntas && Array.isArray(data.preguntas)) {
           setPreguntas(data.preguntas);
        }
        setTimeout(() => {
          alert("¡Evaluación generada con IA exitosamente!");
          setGenerandoIA(false);
          setProgresoGeneracion(0);
        }, 500);
      } else {
        clearInterval(progressInterval);
        setGenerandoIA(false);
        setProgresoGeneracion(0);
        const errorData = await response.json();
        alert(`Error al generar: ${errorData.detail || "Error interno del servidor"}`);
      }
    } catch (error) {
      clearInterval(progressInterval);
      setGenerandoIA(false);
      setProgresoGeneracion(0);
      alert("Error de conexión con el generador de IA. Asegúrate de que el backend esté corriendo y la API key configurada.");
    } finally {
      e.target.value = null;
    }
  };

  const guardarEvaluacion = async () => {
    try {
      const url = evaluacionEditandoId 
        ? `http://127.0.0.1:8000/evaluaciones/${evaluacionEditandoId}`
        : "http://127.0.0.1:8000/evaluaciones";
      const method = evaluacionEditandoId ? "PUT" : "POST";

      const respuesta = await fetch(url, {
        method: method,
        headers: { "Content-Type": "application/json" },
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
      const resp = await fetch(`http://127.0.0.1:8000/evaluaciones/${id}`, { method: 'DELETE' });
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
                onClick={() => setMostrarFormatoJSON(!mostrarFormatoJSON)} 
                style={{ background: 'transparent', border: '1px solid var(--neon-purple)', color: 'var(--neon-purple)', padding: '8px 15px', borderRadius: '5px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px' }}
              >
                ℹ️ Ver Formato JSON
              </button>
              <label className="btn-secundario" style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                 📥 Importar Evaluación (JSON)
                 <input type="file" accept=".json" style={{ display: 'none' }} onChange={handleImportJSON} />
              </label>
              <label className="btn-secundario" style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '5px', background: 'rgba(155, 89, 182, 0.2)', color: '#d2b4de', borderColor: '#9b59b6' }}>
                 {generandoIA ? "⏳ Pensando..." : "✨ IA (Archivos)"}
                 <input type="file" multiple accept=".md,.py,.txt,.json,.csv" style={{ display: 'none' }} onChange={handleGenerarConIA} disabled={generandoIA} />
              </label>
              <label className="btn-secundario" style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '5px', background: 'rgba(155, 89, 182, 0.2)', color: '#d2b4de', borderColor: '#9b59b6' }}>
                 {generandoIA ? "⏳ Pensando..." : "📁 IA (Carpeta)"}
                 <input type="file" webkitdirectory="true" directory="true" multiple style={{ display: 'none' }} onChange={handleGenerarConIA} disabled={generandoIA} />
              </label>
            </div>
            {generandoIA && (
              <div style={{ marginTop: '15px', width: '100%' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px', color: 'var(--neon-purple)', fontWeight: 'bold' }}>
                  <span>Generando Evaluación con IA...</span>
                  <span>{progresoGeneracion}%</span>
                </div>
                <div style={{ width: '100%', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: '10px', overflow: 'hidden', height: '10px' }}>
                  <div style={{ 
                    height: '100%', 
                    width: `${progresoGeneracion}%`, 
                    backgroundColor: 'var(--neon-purple)',
                    transition: 'width 0.5s ease-out'
                  }}></div>
                </div>
              </div>
            )}
            {mostrarFormatoJSON && (
              <div style={{ marginTop: '10px', background: 'rgba(0,0,0,0.4)', border: '1px solid #333', padding: '15px', borderRadius: '5px', width: '100%', fontSize: '0.9rem', color: 'var(--text-muted)', textAlign: 'left' }}>
                <p style={{marginBottom: '10px', color: 'var(--text-main)'}}>El archivo JSON debe tener esta estructura:</p>
                <pre style={{ margin: 0, overflowX: 'auto', background: '#1e1e1e', padding: '10px', borderRadius: '5px' }}>
{`{
  "titulo": "Nombre de tu Evaluación",
  "tipo": "Sets", // "Interrogaciones", "Tareas", "Sets", "Actividades", o "Compilados"
  "contenido": "Material de apoyo opcional...",
  "preguntas": [
    {
      "titulo": "1. Pregunta",
      "objetivo": "Enunciado de la pregunta...",
      "casos_prueba": [
        { "input": "print(tu_funcion())", "output": "output_esperado" }
      ]
    }
  ]
}`}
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
