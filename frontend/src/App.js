import React, { useState, useEffect } from 'react';
import Editor from '@monaco-editor/react';
import './App.css';

function App() {
  const [vistaActual, setVistaActual] = useState('cursos');
  
  const [modalAbierto, setModalAbierto] = useState(false);
  const [evaluacionEditandoId, setEvaluacionEditandoId] = useState(null);
  const [titulo, setTitulo] = useState('');
  const [tipo, setTipo] = useState('Tareas');
  const [preguntas, setPreguntas] = useState([
    { titulo: 'Pregunta 1', objetivo: '', casos_prueba: [{ input: '', output: '' }] }
  ]);
  
  const [evaluaciones, setEvaluaciones] = useState([]);
  const tiposDisponibles = ["Interrogaciones", "Tareas", "Sets", "Actividades", "Compilados"];

  const cargarEvaluaciones = async () => {
    try {
      const respuesta = await fetch("http://127.0.0.1:8000/evaluaciones");
      if (respuesta.ok) {
        const datos = await respuesta.json();
        setEvaluaciones(datos);
      }
    } catch (error) {
      console.error("Error cargando evaluaciones:", error);
    }
  };

  useEffect(() => {
    cargarEvaluaciones();
  }, []);

  const abrirModalCrear = () => {
    setEvaluacionEditandoId(null);
    setTitulo('');
    setTipo('Tareas');
    setPreguntas([{ titulo: 'Pregunta 1', objetivo: '', casos_prueba: [{ input: '', output: '' }] }]);
    setModalAbierto(true);
  };

  const abrirModalEditar = (evaluacion) => {
    setEvaluacionEditandoId(evaluacion.id);
    setTitulo(evaluacion.titulo);
    setTipo(evaluacion.tipo || 'Tareas');
    setPreguntas(evaluacion.preguntas || []);
    setModalAbierto(true);
  };

  const agregarPregunta = () => {
    setPreguntas([...preguntas, { titulo: `Pregunta ${preguntas.length + 1}`, objetivo: '', casos_prueba: [{ input: '', output: '' }] }]);
  };

  const actualizarPregunta = (pIndex, campo, valor) => {
    const nuevas = [...preguntas];
    nuevas[pIndex][campo] = valor;
    setPreguntas(nuevas);
  };

  const agregarCasoPrueba = (pIndex) => {
    const nuevas = [...preguntas];
    nuevas[pIndex].casos_prueba.push({ input: '', output: '' });
    setPreguntas(nuevas);
  };

  const actualizarCasoPrueba = (pIndex, cIndex, campo, valor) => {
    const nuevas = [...preguntas];
    nuevas[pIndex].casos_prueba[cIndex][campo] = valor;
    setPreguntas(nuevas);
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

  const [evaluacionActivaId, setEvaluacionActivaId] = useState(1);
  const [preguntaActivaId, setPreguntaActivaId] = useState(1);
  const [sesiones, setSesiones] = useState({});
  const [ejecutando, setEjecutando] = useState(false);
  const [pantallaCompleta, setPantallaCompleta] = useState(false);

  const sesionKey = `${evaluacionActivaId}-${preguntaActivaId}`;
  const codigoActual = sesiones[sesionKey]?.codigo ?? 'print("¡Hola BQ! Escribe tu código aquí...")';
  const consolaActual = sesiones[sesionKey]?.consola ?? 'Esperando ejecución...';

  const actualizarSesion = (campo, valor) => {
    setSesiones(prev => ({
      ...prev,
      [sesionKey]: {
        ...(prev[sesionKey] || { codigo: 'print("¡Hola BQ! Escribe tu código aquí...")', consola: 'Esperando ejecución...' }),
        [campo]: valor
      }
    }));
  };

  const manejarEjecucion = async () => {
    setEjecutando(true);
    actualizarSesion('consola', "Enviando código al Juez BQ...");

    try {
      const respuesta = await fetch("http://127.0.0.1:8000/ejecutar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lenguaje: "python",
          codigo: codigoActual,
          id_evaluacion: evaluacionActivaId,
          id_pregunta: preguntaActivaId
        })
      });

      const datos = await respuesta.json();

      if (datos.status === "completado" || datos.status === "error_codigo") {
        actualizarSesion('consola', datos.salida + (datos.errores ? "\nErrores:\n" + datos.errores : ""));
      } else {
        actualizarSesion('consola', `Error del servidor:\n${datos.mensaje}`);
      }
    } catch (error) {
      actualizarSesion('consola', "Error de conexión: ¿Está encendido el servidor Python?");
    }

    setEjecutando(false);
  };

  const renderPantallaCursos = () => (
    <div className="pantalla-centrada">
      <h1 className="titulo-pantalla">Tus Cursos</h1>
      <div className="grid-cursos">
        <div className="tarjeta-curso" onClick={() => setVistaActual('dashboard')}>
          <h2>Programación Avanzada</h2>
          <p>Sigla: IIC2233</p>
          <div style={{ marginTop: '20px', color: 'var(--neon-cyan)', fontSize: '0.9rem' }}>
            Acceder al curso ➔
          </div>
        </div>
      </div>
    </div>
  );

  const renderPantallaDashboard = () => (
    <div className="dashboard-contenedor">
      <div className="header-dashboard">
        <h1 className="titulo-pantalla" style={{ marginBottom: 0 }}>Evaluaciones</h1>
        <button className="btn-crear" onClick={abrirModalCrear}>+ Crear Evaluación</button>
      </div>

      {evaluaciones.length === 0 && (
        <div style={{ padding: '20px', color: 'var(--text-muted)', textAlign: 'center' }}>
          No hay evaluaciones creadas. ¡Crea una nueva!
        </div>
      )}

      {tiposDisponibles.map(t => {
        const evalsDeTipo = evaluaciones.filter(e => e.tipo === t);
        if (evalsDeTipo.length === 0) return null;
        
        return (
          <div className="seccion-evaluaciones" key={t}>
            <div className="cabecera-seccion">
              <span>{t}</span>
              <span>{evalsDeTipo.length}</span>
            </div>
            {evalsDeTipo.map(item => (
              <div key={item.id} className="item-evaluacion" style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                <div onClick={() => {
                  setEvaluacionActivaId(item.id);
                  setPreguntaActivaId(item.preguntas?.[0]?.id || 1);
                  setVistaActual('editor');
                }} style={{flexGrow: 1}}>
                  <div className="item-info">
                    <h3>{item.titulo}</h3>
                    <p>ID: {item.id} | {item.preguntas?.length || 0} Preguntas</p>
                  </div>
                </div>
                <button 
                  onClick={(e) => { e.stopPropagation(); abrirModalEditar(item); }} 
                  style={{background: 'var(--neon-purple)', color: 'white', border: 'none', padding: '8px 15px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold'}}
                >
                  ✎ Editar
                </button>
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );

  const renderPantallaEditor = () => {
    const evaluacionActual = evaluaciones.find(e => e.id === evaluacionActivaId);
    
    if (!evaluacionActual) {
      return (
        <div style={{ padding: '40px', color: 'var(--text-main)' }}>
          <h2>Evaluación no encontrada.</h2>
          <button className="btn-secundario" onClick={() => setVistaActual('dashboard')} style={{ marginTop: '20px' }}>Volver</button>
        </div>
      );
    }

    const preguntaActual = evaluacionActual.preguntas?.find(p => p.id === preguntaActivaId) || evaluacionActual.preguntas?.[0];

    return (
      <div className="contenedor-principal" style={{ display: 'flex', flexDirection: 'row', width: '100%', height: 'calc(100vh - 60px)' }}>
        
        {!pantallaCompleta && (
          <aside style={{ width: '250px', background: 'var(--panel-bg)', borderRight: '1px solid #333', overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
            <div style={{ padding: '20px', borderBottom: '1px solid #333' }}>
              <button
                onClick={() => setVistaActual('dashboard')}
                style={{ background: 'transparent', color: 'var(--neon-cyan)', border: 'none', cursor: 'pointer', fontWeight: 'bold' }}
              >
                🡨 Volver al Dashboard
              </button>
            </div>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {evaluacionActual.preguntas?.map((p, index) => (
                <li 
                  key={p.id}
                  onClick={() => setPreguntaActivaId(p.id)}
                  style={{
                    padding: '15px 20px',
                    cursor: 'pointer',
                    background: preguntaActivaId === p.id ? 'rgba(0, 240, 255, 0.1)' : 'transparent',
                    borderLeft: preguntaActivaId === p.id ? '4px solid var(--neon-cyan)' : '4px solid transparent',
                    color: preguntaActivaId === p.id ? 'white' : 'var(--text-muted)',
                    transition: 'all 0.2s'
                  }}
                >
                  &lt;/&gt; {p.titulo}
                </li>
              ))}
            </ul>
          </aside>
        )}

        <main className="espacio-trabajo" style={{ 
          display: 'flex', flexGrow: 1, 
          position: pantallaCompleta ? 'fixed' : 'relative',
          top: pantallaCompleta ? 0 : 'auto', left: pantallaCompleta ? 0 : 'auto',
          width: pantallaCompleta ? '100vw' : 'auto', height: pantallaCompleta ? '100vh' : 'auto',
          zIndex: pantallaCompleta ? 9999 : 1, background: 'var(--bg-color)'
        }}>
          {!pantallaCompleta && (
            <section className="panel-enunciado" style={{ flex: 1, overflowY: 'auto', padding: '40px' }}>
              <h1 style={{ color: 'white', borderBottom: '2px solid #333', paddingBottom: '10px' }}>
                {preguntaActual?.titulo || "Pregunta"}
              </h1>
              <h2 style={{ marginTop: '20px', color: 'var(--neon-purple)' }}>Objetivo</h2>
              <p style={{ whiteSpace: 'pre-wrap', color: 'var(--text-main)', lineHeight: 1.6 }}>
                {preguntaActual?.objetivo || "Sin objetivo definido."}
              </p>
            </section>
          )}

          <section className="panel-editor" style={{ flex: pantallaCompleta ? 1 : 1.2, display: 'flex', flexDirection: 'column', borderLeft: pantallaCompleta ? 'none' : '1px solid #333' }}>
            <div className="editor-tab" style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#1e1e1e', padding: '10px 20px', borderBottom: '1px solid #333'}}>
              <span style={{ color: 'white', fontWeight: 'bold' }}>code.py - Python Editor</span>
              
              <div style={{ display: 'flex', gap: '10px' }}>
                <button 
                  onClick={() => setPantallaCompleta(!pantallaCompleta)}
                  style={{
                    background: 'transparent', color: '#8b8d98', border: '1px solid #8b8d98', 
                    padding: '8px 15px', borderRadius: '5px', cursor: 'pointer', transition: 'all 0.2s'
                  }}
                  title="Pantalla Completa"
                >
                  {pantallaCompleta ? '🗗 Restaurar' : '🗖 Expandir'}
                </button>
                <button 
                  onClick={manejarEjecucion} 
                  disabled={ejecutando}
                  style={{
                    background: 'var(--neon-purple)', color: 'white', border: 'none', 
                    padding: '8px 20px', borderRadius: '5px', cursor: ejecutando ? 'not-allowed' : 'pointer',
                    fontWeight: 'bold', opacity: ejecutando ? 0.7 : 1, transition: 'all 0.2s'
                  }}
                >
                  {ejecutando ? 'Evaluando...' : '▶ Ejecutar'}
                </button>
              </div>
            </div>
            
            <div style={{ flexGrow: 1, position: 'relative' }}>
              <Editor
                height="100%"
                defaultLanguage="python"
                theme="vs-dark"
                value={codigoActual}
                onChange={(value) => actualizarSesion('codigo', value || '')}
                options={{
                  renderWhitespace: "all",
                  minimap: { enabled: false },
                  fontSize: 14,
                  wordWrap: "on",
                  automaticLayout: true
                }}
              />
            </div>
            
            <div className="consola-salida" style={{
              height: pantallaCompleta ? '30%' : '35%', backgroundColor: '#1e1e1e', color: '#00f0ff', 
              padding: '15px', fontFamily: 'monospace', borderTop: '1px solid #333',
              overflowY: 'auto', whiteSpace: 'pre-wrap', lineHeight: 1.5
            }}>
              <span style={{color: '#8b8d98', fontWeight: 'bold', marginBottom: '10px', display: 'block'}}>Juez Automático BQ &gt;</span>
              {consolaActual}
            </div>
          </section>
        </main>
      </div>
    );
  };

  return (
    <div className="app-container">
      <header className="navegacion-superior">
        <div className="logo-clearn" onClick={() => setVistaActual('cursos')} style={{ cursor: 'pointer' }}>BQ</div>
        <div className="breadcrumb">
          <span>Estudiante</span> {vistaActual !== 'cursos' && <> {'>'} <span>Programación Avanzada</span> </>}
          {vistaActual === 'editor' && <> {'>'} <span>Resolviendo...</span> </>}
        </div>
        <div className="iconos-usuario">
          <div className="icono-perfil" />
          <div className="perfil-iniciales">BE</div>
        </div>
      </header>

      {vistaActual === 'cursos' && renderPantallaCursos()}
      {vistaActual === 'dashboard' && renderPantallaDashboard()}
      {vistaActual === 'editor' && renderPantallaEditor()}

      {modalAbierto && (
        <div className="modal-overlay" style={{ overflowY: 'auto', padding: '20px' }}>
          <div className="modal-contenido" style={{ maxWidth: '800px', margin: 'auto' }}>
            <div className="modal-header">
              <h2>{evaluacionEditandoId ? "Editar Evaluación" : "Crear Nueva Evaluación"}</h2>
              <button className="btn-cerrar" onClick={() => setModalAbierto(false)}>✕</button>
            </div>
            
            <div className="modal-body">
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
              
              <hr style={{ borderColor: '#333', margin: '30px 0' }}/>
              
              <div className="preguntas-section">
                <h3 style={{color: 'var(--neon-purple)', marginBottom: '15px'}}>Preguntas ({preguntas.length})</h3>
                
                {preguntas.map((pregunta, pIndex) => (
                  <div key={pIndex} style={{ background: 'rgba(255,255,255,0.02)', padding: '20px', borderRadius: '10px', marginBottom: '20px', border: '1px solid #333' }}>
                    <div className="form-group">
                      <label>Título de la Pregunta {pIndex + 1}</label>
                      <input type="text" className="input-neon" value={pregunta.titulo} onChange={(e) => actualizarPregunta(pIndex, 'titulo', e.target.value)} />
                    </div>
                    
                    <div className="form-group">
                      <label>Enunciado / Objetivo</label>
                      <textarea className="textarea-neon" rows="3" value={pregunta.objetivo} onChange={(e) => actualizarPregunta(pIndex, 'objetivo', e.target.value)}></textarea>
                    </div>
                    
                    <div className="casos-prueba-section" style={{ marginTop: '15px', background: 'rgba(0,0,0,0.3)', padding: '15px', borderRadius: '5px' }}>
                      <h4 style={{marginBottom: '10px', color: '#8b8d98'}}>Casos de Prueba</h4>
                      {pregunta.casos_prueba.map((caso, cIndex) => (
                        <div key={cIndex} className="caso-prueba-row" style={{ display: 'flex', gap: '10px' }}>
                          <div className="form-group" style={{ flex: 1 }}>
                            <input type="text" className="input-neon" placeholder="Input" value={caso.input} onChange={(e) => actualizarCasoPrueba(pIndex, cIndex, 'input', e.target.value)} />
                          </div>
                          <div className="form-group" style={{ flex: 1 }}>
                            <input type="text" className="input-neon" placeholder="Output Esperado" value={caso.output} onChange={(e) => actualizarCasoPrueba(pIndex, cIndex, 'output', e.target.value)} />
                          </div>
                        </div>
                      ))}
                      <button className="btn-secundario" style={{ fontSize: '0.8rem', padding: '5px 10px' }} onClick={() => agregarCasoPrueba(pIndex)}>+ Añadir Caso a esta Pregunta</button>
                    </div>
                  </div>
                ))}
                
                <button className="btn-secundario" onClick={agregarPregunta} style={{ width: '100%' }}>+ Añadir Nueva Pregunta</button>
              </div>
            </div>
            
            <div className="modal-footer">
              <button className="btn-secundario" onClick={() => setModalAbierto(false)}>Cancelar</button>
              <button className="btn-crear" onClick={guardarEvaluacion}>Guardar Evaluación</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;