import React, { useState, useEffect } from 'react';
import Editor from '@monaco-editor/react';
import { Book, FlaskConical, Code2, PenLine, Save, FolderOpen, Play, Trash2 } from 'lucide-react';
import HistorialModal from './components/modals/HistorialModal';
import CursoModal from './components/modals/CursoModal';
import './App.css';

function App() {
  const [vistaActual, setVistaActual] = useState('cursos');
  
  const [modalAbierto, setModalAbierto] = useState(false);
  const [evaluacionEditandoId, setEvaluacionEditandoId] = useState(null);
  const [titulo, setTitulo] = useState('');
  const [tipo, setTipo] = useState('Tareas');
  const [contenidoEvaluacion, setContenidoEvaluacion] = useState('');
  const [preguntas, setPreguntas] = useState([
    { titulo: 'Pregunta 1', objetivo: '', casos_prueba: [{ input: '', output: '' }] }
  ]);
  
  const [evaluaciones, setEvaluaciones] = useState([]);
  const tiposDisponibles = ["Interrogaciones", "Tareas", "Sets", "Actividades", "Compilados"];
  const [mostrarFormatoJSON, setMostrarFormatoJSON] = useState(false);



  const abrirModalCrear = () => {
    setEvaluacionEditandoId(null);
    setTitulo('');
    setTipo('Tareas');
    setContenidoEvaluacion('');
    setPreguntas([{ titulo: 'Pregunta 1', objetivo: '', casos_prueba: [{ input: '', output: '' }] }]);
    setModalAbierto(true);
  };

  const abrirModalEditar = (evaluacion) => {
    setEvaluacionEditandoId(evaluacion.id);
    setTitulo(evaluacion.titulo);
    setTipo(evaluacion.tipo || 'Tareas');
    setContenidoEvaluacion(evaluacion.contenido || '');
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

  const eliminarPregunta = (preguntaIndex) => {
    if(!window.confirm("¿Seguro que deseas eliminar esta pregunta?")) return;
    const nuevas = [...preguntas];
    nuevas.splice(preguntaIndex, 1);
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


  const [evaluacionActivaId, setEvaluacionActivaId] = useState(1);
  const [preguntaActivaId, setPreguntaActivaId] = useState(1);
  const [sesiones, setSesiones] = useState({});
  const [ejecutando, setEjecutando] = useState(false);
  const [pantallaCompleta, setPantallaCompleta] = useState(false);

  const [cursos, setCursos] = useState(() => {
    const guardados = localStorage.getItem('clearn_cursos');
    if (guardados) return JSON.parse(guardados);
    return [
      { id: 1, nombre: 'Programación Avanzada', sigla: 'IIC2233' }
    ];
  });
  const [cursoActivo, setCursoActivo] = useState(null);

  useEffect(() => {
    localStorage.setItem('clearn_cursos', JSON.stringify(cursos));
  }, [cursos]);

  const [modalCursoAbierto, setModalCursoAbierto] = useState(false);
  const [cursoEditando, setCursoEditando] = useState(null);

  const abrirModalEditarCurso = (e, curso) => {
    e.stopPropagation();
    setCursoEditando(curso);
    setModalCursoAbierto(true);
  };

  const eliminarCurso = (id) => {
    if(window.confirm("¿Seguro que deseas eliminar este curso? Se borrará de tu vista local.")) {
      setCursos(cursos.filter(c => c.id !== id));
      if (cursoActivo && cursoActivo.id === id) {
        setCursoActivo(null);
      }
      setModalCursoAbierto(false);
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

  const [codigoUltimoGuardado, setCodigoUltimoGuardado] = useState({});

  const sesionKey = `${evaluacionActivaId}-${preguntaActivaId}`;
  const codigoActual = sesiones[sesionKey]?.codigo ?? 'print("¡Hola BQ! Escribe tu código aquí...")';
  const consolaActual = sesiones[sesionKey]?.consola ?? 'Esperando ejecución...';
  const resultadosActuales = sesiones[sesionKey]?.resultados_tests ?? [];
  const codigoSinCambios = codigoUltimoGuardado[sesionKey] !== undefined && codigoActual === codigoUltimoGuardado[sesionKey];

  const [pestanaActiva, setPestanaActiva] = useState('instrucciones');
  const [testSeleccionado, setTestSeleccionado] = useState(0);
  const [historialAbierto, setHistorialAbierto] = useState(false);
  const [historialCodigos, setHistorialCodigos] = useState([]);
  const [inputPersonalizado, setInputPersonalizado] = useState("");
  const [ejecutandoPersonalizado, setEjecutandoPersonalizado] = useState(false);

  const cargarEvaluaciones = async () => {
    try {
      const respuesta = await fetch("http://127.0.0.1:8000/evaluaciones");
      if (respuesta.ok) {
        const datos = await respuesta.json();
        setEvaluaciones(datos);
      }
      
      const respTodos = await fetch("http://127.0.0.1:8000/codigo_guardado/todos");
      if (respTodos.ok) {
        const todosHistorial = await respTodos.json();
        
        setSesiones(prev => {
          const nuevasSesiones = { ...prev };
          Object.keys(todosHistorial).forEach(key => {
            if (!nuevasSesiones[key] || nuevasSesiones[key].codigo === 'print("¡Hola BQ! Escribe tu código aquí...")') {
               nuevasSesiones[key] = {
                 codigo: todosHistorial[key].codigo,
                 resultados_tests: todosHistorial[key].resultados_tests || [],
                 consola: 'Esperando ejecución...'
               };
            }
          });
          return nuevasSesiones;
        });
        
        setCodigoUltimoGuardado(prev => {
          const nuevosUltimos = { ...prev };
          Object.keys(todosHistorial).forEach(key => {
            nuevosUltimos[key] = todosHistorial[key].codigo;
          });
          return nuevosUltimos;
        });
      }
    } catch (error) {
      console.error("Error cargando evaluaciones o historial:", error);
    }
  };

  useEffect(() => {
    cargarEvaluaciones();
  }, []);

  const cargarHistorial = async () => {
    try {
      const resp = await fetch(`http://127.0.0.1:8000/codigo_guardado/${evaluacionActivaId}/${preguntaActivaId}`);
      if (resp.ok) {
        const datos = await resp.json();
        setHistorialCodigos(datos);
        setHistorialAbierto(true);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (preguntaActivaId === 'revisar' || preguntaActivaId === 'contenidos') return;
    
    const fetchLatestCode = async () => {
      try {
        const resp = await fetch(`http://127.0.0.1:8000/codigo_guardado/${evaluacionActivaId}/${preguntaActivaId}`);
        if (resp.ok) {
          const datos = await resp.json();
          if (datos && datos.length > 0) {
            const ultimoGuardado = datos[datos.length - 1];
            
            setCodigoUltimoGuardado(prev => ({
              ...prev,
              [`${evaluacionActivaId}-${preguntaActivaId}`]: ultimoGuardado.codigo
            }));
            
            setSesiones(prev => {
              const key = `${evaluacionActivaId}-${preguntaActivaId}`;
              if (!prev[key] || prev[key].codigo === 'print("¡Hola BQ! Escribe tu código aquí...")') {
                return {
                  ...prev,
                  [key]: {
                    ...(prev[key] || { consola: 'Esperando ejecución...' }),
                    codigo: ultimoGuardado.codigo,
                    resultados_tests: ultimoGuardado.resultados_tests || []
                  }
                };
              }
              return prev;
            });
          }
        }
      } catch (e) {
        console.error(e);
      }
    };
    
    fetchLatestCode();
  }, [evaluacionActivaId, preguntaActivaId]);

  const guardarCodigoBackend = async (codigo = codigoActual, resultados = resultadosActuales, silently = false) => {
    try {
      const resp = await fetch(`http://127.0.0.1:8000/guardar_codigo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id_evaluacion: evaluacionActivaId,
          id_pregunta: preguntaActivaId,
          codigo: codigo,
          resultados_tests: resultados
        })
      });
      if (resp.ok && !silently) {
        alert("¡Código guardado exitosamente!");
      }
    } catch (e) {
      if (!silently) alert("Error al guardar el código");
    }
  };

  const ejecutarCustom = async () => {
    setEjecutandoPersonalizado(true);
    actualizarSesion('consola', "Ejecutando caso personalizado...");
    setPestanaActiva('personalizado'); // Keep tab open
    try {
      const resp = await fetch(`http://127.0.0.1:8000/ejecutar_personalizado`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          codigo: codigoActual,
          input_data: inputPersonalizado
        })
      });
      const datos = await resp.json();
      if (datos.status === "completado" || datos.status === "error_codigo") {
        actualizarSesion('consola', "--- SALIDA PERSONALIZADA ---\n" + datos.salida + (datos.errores ? "\nErrores:\n" + datos.errores : ""));
      } else {
        actualizarSesion('consola', `Error:\n${datos.mensaje}`);
      }
    } catch (e) {
      actualizarSesion('consola', "Error de conexión");
    }
    setEjecutandoPersonalizado(false);
  };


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
        if (datos.resultados_tests) {
          actualizarSesion('resultados_tests', datos.resultados_tests);
          guardarCodigoBackend(codigoActual, datos.resultados_tests, true);
          setCodigoUltimoGuardado(prev => ({...prev, [sesionKey]: codigoActual}));
          setPestanaActiva('comparacion'); // Switch to comparison tab automatically
        } else {
          guardarCodigoBackend(codigoActual, [], true);
          setCodigoUltimoGuardado(prev => ({...prev, [sesionKey]: codigoActual}));
        }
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
      <div style={{ textAlign: 'center', marginBottom: '50px', marginTop: '-20px' }}>
        <h1 style={{ fontSize: '4.5rem', fontWeight: '800', color: 'var(--neon-cyan)', textShadow: '0 0 25px rgba(0, 240, 255, 0.5)', letterSpacing: '2px', margin: '0' }}>
          BeyondQuest
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '1.2rem', marginTop: '10px' }}>Plataforma de Aprendizaje Avanzado</p>
      </div>
      
      <div style={{ width: '100%', maxWidth: '1000px', display: 'flex', justifyContent: 'flex-start', marginBottom: '20px' }}>
        <h2 style={{ color: 'var(--text-main)', fontSize: '1.8rem', borderBottom: '2px solid rgba(255,255,255,0.1)', paddingBottom: '10px', width: '100%', textAlign: 'left' }}>
          Mis Cursos
        </h2>
      </div>
      
      <div className="grid-cursos" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '20px', width: '100%', maxWidth: '1000px' }}>
        {cursos.map(c => (
          <div key={c.id} className="tarjeta-curso" onClick={() => { setCursoActivo(c); setVistaActual('dashboard'); }} style={{ position: 'relative' }}>
            <button 
              onClick={(e) => abrirModalEditarCurso(e, c)} 
              style={{ position: 'absolute', top: '10px', right: '10px', background: 'rgba(255, 255, 255, 0.1)', color: 'white', border: 'none', borderRadius: '5px', width: '30px', height: '30px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              title="Editar curso"
            >
              ✎
            </button>
            <h2>{c.nombre}</h2>
            <p>Sigla: {c.sigla}</p>
            <div style={{ marginTop: '20px', color: 'var(--neon-cyan)', fontSize: '0.9rem' }}>
              Acceder al curso ➔
            </div>
          </div>
        ))}
        
        <div className="tarjeta-curso" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', border: '1px dashed var(--text-muted)', background: 'transparent' }} onClick={() => {
          const nombre = prompt("Nombre del nuevo curso:");
          if (!nombre) return;
          const sigla = prompt("Sigla del curso (ej: IIC1103):");
          setCursos([...cursos, { id: Date.now(), nombre, sigla: sigla || '' }]);
        }}>
          <h1 style={{ color: 'var(--text-muted)', margin: 0, fontSize: '3rem' }}>+</h1>
          <p style={{ color: 'var(--text-muted)' }}>Crear nuevo curso</p>
        </div>
      </div>

      <CursoModal 
        modalCursoAbierto={modalCursoAbierto} setModalCursoAbierto={setModalCursoAbierto}
        cursoEditando={cursoEditando} setCursoEditando={setCursoEditando}
        eliminarCurso={eliminarCurso} cursos={cursos} setCursos={setCursos}
      />
    </div>
  );

  const calcularPorcentajeEvaluacion = (evaluacion) => {
    let testsTotales = 0;
    let testsPasados = 0;
    
    if (!evaluacion.preguntas || evaluacion.preguntas.length === 0) return null;
    
    let tieneTests = false;
    
    evaluacion.preguntas.forEach(p => {
      const casos = p.casos_prueba || [];
      if (casos.length > 0) {
        tieneTests = true;
        testsTotales += casos.length;
        
        const key = `${evaluacion.id}-${p.id}`;
        const resultados = sesiones[key]?.resultados_tests || [];
        testsPasados += resultados.filter(r => r.estado === 'pasado').length;
      }
    });
    
    if (!tieneTests || testsTotales === 0) return null;
    
    return Math.round((testsPasados / testsTotales) * 100);
  };

  const renderPantallaDashboard = () => (
    <div className="dashboard-contenedor">
      <div className="header-dashboard">
        <h1 className="titulo-pantalla" style={{ marginBottom: 0 }}>Evaluaciones - {cursoActivo ? cursoActivo.nombre : 'Programación Avanzada'}</h1>
        <button className="btn-crear" onClick={abrirModalCrear}>+ Crear Evaluación</button>
      </div>

      {evaluaciones.length === 0 && (
        <div style={{ padding: '20px', color: 'var(--text-muted)', textAlign: 'center' }}>
          No hay evaluaciones creadas. ¡Crea una nueva!
        </div>
      )}

      {tiposDisponibles.map(t => {
        const evalsDeTipo = evaluaciones.filter(e => e.tipo === t && (e.curso_id === (cursoActivo ? cursoActivo.id : 1) || (!e.curso_id && (cursoActivo ? cursoActivo.id === 1 : true))));
        if (evalsDeTipo.length === 0) return null;
        
        return (
          <div className="seccion-evaluaciones" key={t}>
            <div className="cabecera-seccion">
              <span>{t}</span>
              <span>{evalsDeTipo.length}</span>
            </div>
            {evalsDeTipo.map(item => {
              const porcentaje = calcularPorcentajeEvaluacion(item);
              return (
                <div key={item.id} className="item-evaluacion" style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                  <div onClick={() => {
                    setEvaluacionActivaId(item.id);
                    setPreguntaActivaId('contenidos');
                    setVistaActual('editor');
                  }} style={{flexGrow: 1, display: 'flex', alignItems: 'center', gap: '20px'}}>
                    
                    {porcentaje !== null && (
                      <div style={{
                        width: '50px', height: '50px', borderRadius: '50%', 
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        background: `conic-gradient(var(--neon-cyan) ${porcentaje}%, transparent 0)`,
                        border: '2px solid rgba(0, 240, 255, 0.2)',
                        position: 'relative',
                        flexShrink: 0
                      }}>
                        <div style={{ 
                          position: 'absolute', width: '40px', height: '40px', 
                          background: 'var(--bg-panel)', borderRadius: '50%', 
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontWeight: 'bold', color: 'var(--text-main)', fontSize: '0.8rem'
                        }}>
                          {porcentaje}%
                        </div>
                      </div>
                    )}

                    <div className="item-info">
                      <h3>{item.titulo}</h3>
                      <p>ID: {item.id} | {item.preguntas?.length || 0} Preguntas</p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button 
                      onClick={(e) => { e.stopPropagation(); abrirModalEditar(item); }} 
                      style={{background: 'var(--neon-purple)', color: 'white', border: 'none', padding: '8px 15px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold'}}
                    >
                      ✎ Editar
                    </button>
                  </div>
                </div>
              );
            })}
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
              <li
                onClick={() => setPreguntaActivaId('contenidos')}
                style={{
                  padding: '15px 20px',
                  cursor: 'pointer',
                  background: preguntaActivaId === 'contenidos' ? 'rgba(0, 240, 255, 0.1)' : 'transparent',
                  borderLeft: preguntaActivaId === 'contenidos' ? '4px solid var(--neon-cyan)' : '4px solid transparent',
                  color: preguntaActivaId === 'contenidos' ? 'white' : 'var(--text-muted)',
                  transition: 'all 0.2s',
                  marginBottom: '10px',
                  borderBottom: '1px solid #333'
                }}
              >
                📖 Contenidos
              </li>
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
              <li
                onClick={() => setPreguntaActivaId('revisar')}
                style={{
                  padding: '15px 20px',
                  cursor: 'pointer',
                  background: preguntaActivaId === 'revisar' ? 'rgba(0, 240, 255, 0.1)' : 'transparent',
                  borderLeft: preguntaActivaId === 'revisar' ? '4px solid var(--neon-cyan)' : '4px solid transparent',
                  color: preguntaActivaId === 'revisar' ? 'white' : 'var(--text-muted)',
                  transition: 'all 0.2s',
                  marginTop: '10px',
                  borderTop: '1px solid #333'
                }}
              >
                ≡ Revisar
              </li>
            </ul>
          </aside>
        )}

        <main className="espacio-trabajo" style={{ 
          display: 'flex', flexGrow: 1, 
          position: pantallaCompleta ? 'fixed' : 'relative',
          top: pantallaCompleta ? 0 : 'auto', left: pantallaCompleta ? 0 : 'auto',
          width: pantallaCompleta ? '100vw' : '100%', height: pantallaCompleta ? '100vh' : '100%',
          zIndex: pantallaCompleta ? 9999 : 1, background: 'var(--bg-color)'
        }}>
          {preguntaActivaId === 'contenidos' ? (
            <div style={{ flexGrow: 1, padding: '40px', overflowY: 'auto', backgroundColor: 'var(--bg-dark)' }}>
              <h1 style={{ color: 'var(--text-main)', marginBottom: '30px' }}>Contenidos y Material de Apoyo</h1>
              <div style={{ background: 'var(--bg-panel)', borderRadius: '10px', padding: '30px', border: '1px solid #333', whiteSpace: 'pre-wrap', lineHeight: '1.6', fontSize: '1.1rem', color: 'var(--text-main)' }}>
                {evaluacionActual.contenido || "No hay contenidos adicionales para esta evaluación."}
              </div>
            </div>
          ) : preguntaActivaId === 'revisar' ? (
            <div style={{ flexGrow: 1, padding: '40px', overflowY: 'auto', backgroundColor: 'var(--bg-dark)' }}>
              <h1 style={{ color: 'var(--text-main)', marginBottom: '30px' }}>Resumen de Evaluación: {evaluacionActual.titulo}</h1>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '900px' }}>
                {evaluacionActual.preguntas?.map((p, idx) => {
                  const key = `${evaluacionActual.id}-${p.id}`;
                  const resultados = sesiones[key]?.resultados_tests || [];
                  const totalCasos = p.casos_prueba?.length || 0;
                  const correctos = resultados.filter(r => r.estado === 'pasado').length;
                  const fallidos = resultados.filter(r => r.estado === 'fallado').length;
                  const errores = resultados.filter(r => r.estado === 'error').length;
                  
                  const puntajeObtenido = totalCasos > 0 ? Math.round((correctos / totalCasos) * 100) : 0;
                  
                  return (
                    <div key={p.id} style={{ background: 'var(--bg-panel)', borderRadius: '10px', padding: '20px', border: '1px solid #333' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                        <div>
                          <h3 style={{ margin: 0, color: 'var(--text-main)' }}>{idx + 1}. {p.titulo}</h3>
                          {resultados.length > 0 && (
                            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                              Tiempo prom: {Math.round(resultados.reduce((acc, r) => acc + (r.duracion || 0), 0) / resultados.length)}ms
                            </span>
                          )}
                        </div>
                        <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
                          <button 
                            onClick={() => setPreguntaActivaId(p.id)}
                            style={{ background: 'var(--neon-purple)', color: 'white', border: 'none', padding: '8px 15px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}
                          >
                            👁 Ver respuesta
                          </button>
                          <div style={{ padding: '8px 15px', background: 'rgba(255,255,255,0.05)', borderRadius: '5px', fontWeight: 'bold', color: puntajeObtenido === 100 ? '#2ecc71' : (puntajeObtenido > 0 ? '#f1c40f' : 'var(--text-muted)') }}>
                            Puntaje obtenido: {puntajeObtenido} / 100
                          </div>
                        </div>
                      </div>
                      
                      <div style={{ width: '100%', height: '8px', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: '4px', display: 'flex', overflow: 'hidden' }}>
                        {totalCasos > 0 && (
                          <>
                            <div style={{ width: `${(correctos / totalCasos) * 100}%`, backgroundColor: '#2ecc71' }}></div>
                            <div style={{ width: `${(fallidos / totalCasos) * 100}%`, backgroundColor: '#e74c3c' }}></div>
                            <div style={{ width: `${(errores / totalCasos) * 100}%`, backgroundColor: '#f1c40f' }}></div>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              
              <div style={{ marginTop: '30px', padding: '20px', background: 'rgba(0, 240, 255, 0.1)', borderRadius: '10px', display: 'inline-block', border: '1px solid var(--neon-cyan)' }}>
                <h2 style={{ margin: 0, color: 'var(--neon-cyan)' }}>
                  Puntaje total: {evaluacionActual.preguntas?.reduce((acc, p) => {
                    const key = `${evaluacionActual.id}-${p.id}`;
                    const resultados = sesiones[key]?.resultados_tests || [];
                    const correctos = resultados.filter(r => r.estado === 'pasado').length;
                    const total = p.casos_prueba?.length || 1;
                    return acc + (p.casos_prueba?.length > 0 ? Math.round((correctos / total) * 100) : 0);
                  }, 0)} / {(evaluacionActual.preguntas?.length || 0) * 100}
                </h2>
              </div>
            </div>
          ) : (
            <>
          {!pantallaCompleta && (
            <section className="panel-izquierdo" style={{ width: '50%', flexBasis: '50%', flexShrink: 0, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
              <div className="barra-herramientas">
                <div className="tabs-izquierdos">
                  <button onClick={() => setPestanaActiva('instrucciones')} className={`btn-tab ${pestanaActiva === 'instrucciones' ? 'activo' : ''}`} title="Instrucciones"><Book size={20}/></button>
                  <button onClick={() => setPestanaActiva('test_cases')} className={`btn-tab ${pestanaActiva === 'test_cases' ? 'activo' : ''}`} title="Test Cases Públicos"><FlaskConical size={20}/></button>
                  <button onClick={() => setPestanaActiva('comparacion')} className={`btn-tab ${pestanaActiva === 'comparacion' ? 'activo' : ''}`} title="Comparación de outputs"><Code2 size={20}/></button>
                  <button onClick={() => setPestanaActiva('personalizado')} className={`btn-tab ${pestanaActiva === 'personalizado' ? 'activo' : ''}`} title="Test Case Personalizado"><PenLine size={20}/></button>
                </div>
                <div className="acciones-derechas">
                  <button onClick={guardarCodigoBackend} className="btn-accion" title="Guardar Código"><Save size={20}/></button>
                  <button onClick={cargarHistorial} className="btn-accion" title="Cargar Historial"><FolderOpen size={20}/></button>
                  <button onClick={manejarEjecucion} disabled={ejecutando || codigoSinCambios} className="btn-play" title="Ejecutar Evaluador" style={codigoSinCambios ? { opacity: 0.5, cursor: 'not-allowed', filter: 'grayscale(100%)' } : {}}>
                    <Play size={20}/>
                  </button>
                </div>
              </div>

              <div className="contenido-pestana">
                {pestanaActiva === 'instrucciones' && (
                  <>
                    <h1>{preguntaActual?.titulo || "Pregunta"}</h1>
                    <h2>Objetivo</h2>
                    <p style={{ whiteSpace: 'pre-wrap' }}>{preguntaActual?.objetivo || "Sin objetivo definido."}</p>
                  </>
                )}

                {pestanaActiva === 'test_cases' && (
                  <>
                    <h2>Test Cases Públicos</h2>
                    {preguntaActual?.casos_prueba?.map((caso, idx) => (
                      <div key={idx} className="test-case-item">
                        <div className="test-case-header">
                          <span>Público # {idx + 1}</span>
                        </div>
                        <div className="test-case-body" style={{flexDirection: 'column'}}>
                          <div>
                            <span style={{color: '#8b8d98'}}>Input:</span>
                            <div className="test-case-box">{caso.input || "(Vacío)"}</div>
                          </div>
                          <div>
                            <span style={{color: '#8b8d98'}}>Output Esperado:</span>
                            <div className="test-case-box">{caso.output || "(Vacío)"}</div>
                          </div>
                        </div>
                      </div>
                    ))}
                    {(!preguntaActual?.casos_prueba || preguntaActual.casos_prueba.length === 0) && (
                      <p>Esta pregunta no tiene casos de prueba definidos.</p>
                    )}
                  </>
                )}

                {pestanaActiva === 'comparacion' && (
                  <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                    <div style={{ width: '100%', height: '12px', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: '6px', display: 'flex', overflow: 'hidden', marginBottom: '20px', flexShrink: 0 }}>
                      {preguntaActual?.casos_prueba?.length > 0 && (
                        <>
                          <div style={{ width: `${(resultadosActuales.filter(r => r.estado === 'pasado').length / preguntaActual.casos_prueba.length) * 100}%`, backgroundColor: '#2ecc71', transition: 'width 0.3s' }}></div>
                          <div style={{ width: `${(resultadosActuales.filter(r => r.estado === 'fallado').length / preguntaActual.casos_prueba.length) * 100}%`, backgroundColor: '#e74c3c', transition: 'width 0.3s' }}></div>
                          <div style={{ width: `${(resultadosActuales.filter(r => r.estado === 'error').length / preguntaActual.casos_prueba.length) * 100}%`, backgroundColor: '#f1c40f', transition: 'width 0.3s' }}></div>
                          <div style={{ width: `${(resultadosActuales.filter(r => r.estado === 'timeout').length / preguntaActual.casos_prueba.length) * 100}%`, backgroundColor: '#9b59b6', transition: 'width 0.3s' }}></div>
                        </>
                      )}
                    </div>
                    
                    <div style={{ display: 'flex', gap: '20px', flexGrow: 1, overflow: 'hidden' }}>
                      {/* Master list */}
                      <div style={{ width: '80px', display: 'flex', flexDirection: 'column', gap: '10px', overflowY: 'auto', paddingRight: '5px' }}>
                        {preguntaActual?.casos_prueba?.map((_, idx) => {
                          const res = resultadosActuales[idx];
                          let bgColor = 'rgba(255,255,255,0.02)';
                          let textColor = 'var(--text-muted)';
                          let borderCol = 'transparent';
                          let icon = '⚪';
                          if (res) {
                            if (res.estado === 'pasado') { bgColor = 'rgba(46, 204, 113, 0.1)'; textColor = '#2ecc71'; borderCol = '#2ecc71'; icon = '✅'; }
                            else if (res.estado === 'fallado') { bgColor = 'rgba(231, 76, 60, 0.1)'; textColor = '#e74c3c'; borderCol = '#e74c3c'; icon = '❌'; }
                            else if (res.estado === 'error') { bgColor = 'rgba(241, 196, 15, 0.1)'; textColor = '#f1c40f'; borderCol = '#f1c40f'; icon = '⚠️'; }
                            else if (res.estado === 'timeout') { bgColor = 'rgba(155, 89, 182, 0.1)'; textColor = '#9b59b6'; borderCol = '#9b59b6'; icon = '⏳'; }
                          }
                          return (
                            <button 
                              key={idx}
                              onClick={() => setTestSeleccionado(idx)}
                              style={{
                                padding: '10px 5px', borderRadius: '8px', border: `1px solid ${testSeleccionado === idx ? borderCol : 'transparent'}`,
                                background: testSeleccionado === idx ? bgColor : 'rgba(255,255,255,0.02)',
                                color: textColor, cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '5px',
                                flexShrink: 0
                              }}
                            >
                              <span>{String(idx + 1).padStart(3, '0')}</span>
                              <span style={{ fontSize: '0.8rem' }}>{icon}</span>
                            </button>
                          )
                        })}
                      </div>

                      {/* Detail view */}
                      <div style={{ flex: 1, overflowY: 'auto', paddingRight: '10px' }}>
                        {(() => {
                          const idx = testSeleccionado;
                          const caso = preguntaActual?.casos_prueba?.[idx];
                          const res = resultadosActuales[idx];
                          
                          if (!caso) return <p style={{ color: 'var(--text-muted)' }}>No hay test seleccionado o la pregunta no tiene casos de prueba.</p>;
                          
                          let headerText = "Sin Ejecutar";
                          let headerColor = "var(--text-muted)";
                          let headerBg = "rgba(255,255,255,0.05)";
                          
                          if (res) {
                            if (res.estado === 'pasado') { headerText = "Respuesta Correcta"; headerColor = "#2ecc71"; headerBg = "rgba(46, 204, 113, 0.1)"; }
                            else if (res.estado === 'fallado') { headerText = "Respuesta Incorrecta"; headerColor = "#e74c3c"; headerBg = "rgba(231, 76, 60, 0.1)"; }
                            else if (res.estado === 'error') { headerText = "Error de Ejecución"; headerColor = "#f1c40f"; headerBg = "rgba(241, 196, 15, 0.1)"; }
                            else if (res.estado === 'timeout') { headerText = "Tiempo de Ejecución Excedido"; headerColor = "#9b59b6"; headerBg = "rgba(155, 89, 182, 0.1)"; }
                          }

                          return (
                            <div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                                <div>
                                  <h3 style={{ margin: 0, color: 'var(--text-main)' }}>Test Case Público # {idx + 1}</h3>
                                  {res && res.duracion !== undefined && (
                                    <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Tiempo de ejecución: {res.duracion}ms</span>
                                  )}
                                </div>
                                <div style={{ padding: '8px 15px', borderRadius: '5px', background: headerBg, color: headerColor, fontWeight: 'bold' }}>
                                  {headerText}
                                </div>
                              </div>
                              
                              <h4 style={{ color: 'var(--text-main)', marginBottom: '10px' }}>Comparación de outputs</h4>
                              
                              {res && (res.estado === 'fallado' || res.estado === 'pasado') ? (
                                <div style={{ display: 'flex', gap: '15px', background: 'rgba(255,255,255,0.02)', padding: '15px', borderRadius: '8px', border: '1px solid #333' }}>
                                  <div style={{ flex: 1, overflowX: 'auto' }}>
                                    <span style={{color: '#8b8d98', display: 'block', marginBottom: '10px'}}>Output esperado</span>
                                    <div className="test-case-box" style={{ background: 'rgba(0,0,0,0.5)', minHeight: '80px' }}>
                                      {res.estado === 'pasado' ? caso.output : (res.esperado !== "" ? res.esperado : <span style={{color: '#555', fontStyle: 'italic'}}>(Vacío)</span>)}
                                    </div>
                                  </div>
                                  <div style={{ flex: 1, overflowX: 'auto' }}>
                                    <span style={{color: '#8b8d98', display: 'block', marginBottom: '10px'}}>Tu output</span>
                                    <div className="test-case-box" style={{ background: 'rgba(0,0,0,0.5)', minHeight: '80px' }}>
                                      {res.estado === 'pasado' ? caso.output : (res.obtenido !== "" ? res.obtenido : <span style={{color: '#555', fontStyle: 'italic'}}>(Vacío)</span>)}
                                    </div>
                                  </div>
                                </div>
                              ) : res && res.estado === 'error' ? (
                                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '15px', borderRadius: '8px', border: '1px solid #333' }}>
                                  <span style={{color: '#e74c3c', display: 'block', marginBottom: '10px'}}>Error</span>
                                  <div className="test-case-box" style={{ color: '#e74c3c', background: 'rgba(0,0,0,0.5)', minHeight: '80px' }}>{res.error}</div>
                                </div>
                              ) : res && res.estado === 'timeout' ? (
                                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '15px', borderRadius: '8px', border: '1px solid #333' }}>
                                  <span style={{color: '#9b59b6', display: 'block', marginBottom: '10px'}}>Timeout (Demasiado lento)</span>
                                  <div className="test-case-box" style={{ color: '#9b59b6', background: 'rgba(0,0,0,0.5)', minHeight: '80px' }}>
                                    El código tardó más de 3 segundos en ejecutarse. Esto suele ocurrir por un bucle infinito (while True) o por usar la función input() sin proporcionar la entrada correcta.
                                  </div>
                                </div>
                              ) : (
                                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '15px', borderRadius: '8px', border: '1px solid #333' }}>
                                  <div style={{ display: 'flex', gap: '15px' }}>
                                    <div style={{ flex: 1, overflowX: 'auto' }}>
                                      <span style={{color: '#8b8d98', display: 'block', marginBottom: '10px'}}>Output esperado</span>
                                      <div className="test-case-box" style={{ background: 'rgba(0,0,0,0.5)', minHeight: '80px' }}>{caso.output}</div>
                                    </div>
                                    <div style={{ flex: 1, overflowX: 'auto' }}>
                                      <span style={{color: '#8b8d98', display: 'block', marginBottom: '10px'}}>Tu output</span>
                                      <div className="test-case-box" style={{ background: 'rgba(0,0,0,0.5)', minHeight: '80px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#555' }}>
                                        (Ejecuta tu código)
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              )}

                              <h4 style={{ color: 'var(--text-main)', marginTop: '20px', marginBottom: '10px' }}>Input</h4>
                              <div className="test-case-box" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid #333' }}>{caso.input || "(Vacío)"}</div>
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  </div>
                )}

                {pestanaActiva === 'personalizado' && (
                  <>
                    <h2>Test Case Personalizado</h2>
                    <p style={{marginBottom: '15px'}}>Ingresa un input personalizado para probar tu código.</p>
                    <textarea 
                      className="textarea-neon" 
                      rows="6" 
                      value={inputPersonalizado} 
                      onChange={e => setInputPersonalizado(e.target.value)}
                      placeholder="Escribe tu input aquí..."
                      style={{fontFamily: 'monospace', marginBottom: '15px'}}
                    ></textarea>
                    <button 
                      onClick={ejecutarCustom} 
                      disabled={ejecutandoPersonalizado}
                      className="btn-play" 
                      style={{ width: '100%', padding: '12px', justifyContent: 'center', marginBottom: '20px' }}
                    >
                      {ejecutandoPersonalizado ? 'Ejecutando...' : 'Ejecutar Personalizado'}
                    </button>
                    
                    {consolaActual && consolaActual !== 'Esperando ejecución...' && (
                      <div style={{ background: 'rgba(0,0,0,0.5)', padding: '15px', borderRadius: '8px', border: '1px solid #333', fontFamily: 'monospace', color: '#00f0ff', whiteSpace: 'pre-wrap', overflowY: 'auto' }}>
                        <span style={{color: '#8b8d98', display: 'block', marginBottom: '10px'}}>Output de Consola:</span>
                        {consolaActual}
                      </div>
                    )}
                  </>
                )}
              </div>
            </section>
          )}

          <section className="panel-editor" style={{ width: pantallaCompleta ? '100%' : '50%', flexBasis: pantallaCompleta ? '100%' : '50%', flexGrow: 1, flexShrink: 0, display: 'flex', flexDirection: 'column', borderLeft: pantallaCompleta ? 'none' : '1px solid #333', minWidth: 0 }}>
            <div className="editor-tab" style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#1e1e1e', padding: '10px 20px', borderBottom: '1px solid #333'}}>
              <span style={{ color: 'white', fontWeight: 'bold' }}>code.py - Editor</span>
              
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
              </div>
            </div>
            
            <div style={{ flexGrow: 1, position: 'relative', minHeight: 0, minWidth: 0 }}>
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
                  wordWrap: "off",
                  rulers: [80, 120],
                  automaticLayout: true
                }}
              />
            </div>
          </section>
            </>
          )}
        </main>
      </div>
    );
  };

  return (
    <div className="app-container">
      <header className="navegacion-superior">
        <div className="logo-clearn" onClick={() => setVistaActual('cursos')} style={{ cursor: 'pointer', marginRight: '30px' }}>BeyondQuest</div>
        <div className="breadcrumb">
          <span>Estudiante</span> {vistaActual !== 'cursos' && <> {'>'} <span>{cursoActivo ? cursoActivo.nombre : 'Programación Avanzada'}</span> </>}
          {vistaActual === 'editor' && <> {'>'} <span>Resolviendo...</span> </>}
        </div>
        <div className="iconos-usuario" style={{ display: 'flex', alignItems: 'center', gap: '0' }}>
          <div className="logo-clearn" style={{ cursor: 'default', fontSize: '1.5rem', padding: '0', margin: '0' }}>BQ</div>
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
                </div>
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
      )}

      <HistorialModal 
        historialAbierto={historialAbierto} setHistorialAbierto={setHistorialAbierto}
        historialCodigos={historialCodigos} evaluacionActivaId={evaluacionActivaId}
        preguntaActivaId={preguntaActivaId} setCodigoUltimoGuardado={setCodigoUltimoGuardado}
        setSesiones={setSesiones} codigoActual={codigoActual}
        guardarCodigoBackend={guardarCodigoBackend}
      />
    </div>
  );
}

export default App;