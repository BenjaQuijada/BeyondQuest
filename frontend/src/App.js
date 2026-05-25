import React, { useState, useEffect } from 'react';
import Editor from '@monaco-editor/react';
import { Book, BookOpen, FlaskConical, Code2, PenLine, Save, FolderOpen, Play, Files, Sun, Moon } from 'lucide-react';
import HistorialModal from './components/modals/HistorialModal';
import CursoModal from './components/modals/CursoModal';
import EvaluacionModal from './components/modals/EvaluacionModal';
import DiffViewer from './components/DiffViewer';
import SandboxTerminal from './components/SandboxTerminal';
import LoginScreen from './components/LoginScreen';
import './App.css';

// ==========================================
// RENDERIZADOR DE CONTENIDOS AVANZADO (WASM & MARKDOWN)
// ==========================================

const renderStyles = (text) => {
  const boldParts = text.split(/\*\*(.*?)\*\*/g);
  return boldParts.map((part, index) => {
    if (index % 2 === 1) {
      return <strong key={`b-${index}`}>{part}</strong>;
    }
    const italicParts = part.split(/\*(.*?)\*/g);
    return italicParts.map((iPart, iIndex) => {
      if (iIndex % 2 === 1) {
        return <em key={`i-${iIndex}`}>{iPart}</em>;
      }
      return iPart;
    });
  });
};

const renderInlineText = (text) => {
  if (!text) return '';
  const parts = [];
  const backtickRegex = /`(.*?)`/g;
  let match;
  let lastIndex = 0;
  
  const keywords = [
    'StopIteration', 'try-except', 'try', 'except', 'yield', 
    '__iter__', '__next__', 'next', 'lambda', 'generator', 
    'decorator', 'raise', 'finally', 'with', 'as'
  ];
  
  while ((match = backtickRegex.exec(text)) !== null) {
    const textBefore = text.substring(lastIndex, match.index);
    if (textBefore) {
      parts.push(...renderStyles(textBefore));
    }
    
    const codeContent = match[1];
    const isKeyword = keywords.includes(codeContent.trim()) || 
                      codeContent.includes('__') || 
                      keywords.some(k => codeContent.includes(k));
    
    parts.push(
      <code 
        key={`code-${match.index}`} 
        className={isKeyword ? "keyword-tech-highlight" : "code-normal"}
      >
        {codeContent}
      </code>
    );
    
    lastIndex = backtickRegex.lastIndex;
  }
  
  const textAfter = text.substring(lastIndex);
  if (textAfter) {
    parts.push(...renderStyles(textAfter));
  }
  
  return parts;
};

const flushCurrentBlock = (blocks, type, lines) => {
  if (lines.length === 0) return;
  if (type === 'p') {
    blocks.push({ type: 'p', text: lines.join(' ') });
  } else if (type === 'list') {
    blocks.push({ type: 'list', items: [...lines] });
  } else if (type === 'blockquote') {
    const content = lines.join('\n');
    let calloutType = 'standard';
    let cleanContent = content;
    
    if (content.startsWith('[!TIP]') || content.startsWith('[!PISTA]')) {
      calloutType = 'tip';
      cleanContent = content.replace(/^\[!(TIP|PISTA)\]\s*/i, '');
    } else if (content.startsWith('[!WARNING]') || content.startsWith('[!BORDER]') || content.startsWith('[!ALERT]')) {
      calloutType = 'warning';
      cleanContent = content.replace(/^\[!(WARNING|BORDER|ALERT)\]\s*/i, '');
    } else if (content.startsWith('[!NOTE]') || content.startsWith('[!SCIENCE]') || content.startsWith('[!THEORY]')) {
      calloutType = 'science';
      cleanContent = content.replace(/^\[!(NOTE|SCIENCE|THEORY)\]\s*/i, '');
    } else if (content.includes('💡')) {
      calloutType = 'tip';
      cleanContent = content.replace('💡', '').trim();
    } else if (content.includes('⚠️')) {
      calloutType = 'warning';
      cleanContent = content.replace('⚠️', '').trim();
    } else if (content.includes('🧪')) {
      calloutType = 'science';
      cleanContent = content.replace('🧪', '').trim();
    }
    
    blocks.push({ type: 'blockquote', calloutType, content: cleanContent });
  }
};

const parseMarkdownBlocks = (text) => {
  if (!text) return [];
  const lines = text.split(/\r?\n/);
  const blocks = [];
  
  let currentBlockType = null;
  let currentBlockLines = [];
  
  const flush = () => {
    if (currentBlockLines.length > 0) {
      flushCurrentBlock(blocks, currentBlockType, currentBlockLines);
      currentBlockLines = [];
      currentBlockType = null;
    }
  };
  
  let detailsOpen = false;
  let detailsSummary = 'Ver más';
  let detailsLines = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    
    if (currentBlockType === 'code') {
      if (line.trim().startsWith('```')) {
        blocks.push({
          type: 'code',
          lang: currentBlockLines[0].substring(3).trim(),
          content: currentBlockLines.slice(1).join('\n')
        });
        currentBlockType = null;
        currentBlockLines = [];
      } else {
        currentBlockLines.push(line);
      }
      continue;
    }
    
    if (line.trim().startsWith('```')) {
      flush();
      currentBlockType = 'code';
      currentBlockLines = [line];
      continue;
    }

    if (line.trim().startsWith('<details>')) {
      flush();
      detailsOpen = true;
      detailsSummary = 'Ver más';
      detailsLines = [];
      continue;
    }
    
    if (detailsOpen) {
      if (line.trim().startsWith('</details>')) {
        blocks.push({
          type: 'details',
          summary: detailsSummary,
          content: detailsLines.join('\n')
        });
        detailsOpen = false;
        continue;
      }
      
      if (line.trim().startsWith('<summary>') && line.trim().endsWith('</summary>')) {
        detailsSummary = line.trim().replace('<summary>', '').replace('</summary>', '');
        continue;
      } else if (line.trim().startsWith('<summary>')) {
        const match = line.match(/<summary>(.*?)<\/summary>/);
        if (match) {
          detailsSummary = match[1];
        } else {
          detailsSummary = line.replace('<summary>', '');
        }
        continue;
      }
      
      detailsLines.push(line);
      continue;
    }

    if (line.startsWith('# ')) {
      flush();
      blocks.push({ type: 'h1', text: line.substring(2) });
      continue;
    }
    if (line.startsWith('## ')) {
      flush();
      blocks.push({ type: 'h2', text: line.substring(3) });
      continue;
    }
    if (line.startsWith('### ')) {
      flush();
      blocks.push({ type: 'h3', text: line.substring(4) });
      continue;
    }

    if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
      if (currentBlockType !== 'list') {
        flush();
        currentBlockType = 'list';
      }
      currentBlockLines.push(line.trim().substring(2));
      continue;
    }

    if (line.trim().startsWith('>')) {
      if (currentBlockType !== 'blockquote') {
        flush();
        currentBlockType = 'blockquote';
      }
      currentBlockLines.push(line.trim().substring(1).trim());
      continue;
    }

    if (line.trim() === '---' || line.trim() === '***') {
      flush();
      blocks.push({ type: 'hr' });
      continue;
    }

    if (line.trim() === '') {
      flush();
      continue;
    }

    if (currentBlockType !== 'p' && currentBlockType !== null) {
      flush();
    }
    currentBlockType = 'p';
    currentBlockLines.push(line);
  }

  flush();
  if (detailsOpen) {
    blocks.push({
      type: 'details',
      summary: detailsSummary,
      content: detailsLines.join('\n')
    });
  }

  return blocks;
};


const InteractiveCodeCell = ({ initialCode, cargandoPyodide, onRun, theme = 'dark' }) => {
  const [code, setCode] = useState(initialCode || '');
  const [logs, setLogs] = useState([]);
  const [ejecutando, setEjecutando] = useState(false);
  const [haEjecutado, setHaEjecutado] = useState(false);

  const handleRun = async () => {
    setEjecutando(true);
    setLogs(["[SISTEMA] Iniciando sandbox de Python WASM..."]);
    try {
      const activePy = await onRun();
      if (!activePy) {
        setLogs(prev => [...prev, "[ERROR] No se pudo conectar con el intérprete de Python."]);
        setEjecutando(false);
        return;
      }
      
      setLogs([]);
      let outputLines = [];
      activePy.setStdout({
        batched: (msg) => {
          outputLines.push(msg);
        }
      });
      activePy.setStderr({
        batched: (msg) => {
          outputLines.push("[ERROR] " + msg);
        }
      });
      
      await activePy.runPythonAsync(code);
      
      if (outputLines.length === 0) {
        setLogs(["[SISTEMA] Ejecución completada con éxito (sin salida stdout)"]);
      } else {
        setLogs(outputLines);
      }
      setHaEjecutado(true);
    } catch (e) {
      setLogs([`[ERROR] Excepción de Python:\n${e.message}`]);
      setHaEjecutado(true);
    } finally {
      setEjecutando(false);
    }
  };

  const lineCount = code.split('\n').length;
  const editorHeight = `${Math.max(100, lineCount * 20 + 20)}px`;

  // Dynamic button styling using CSS classes
  let btnClass = 'btn-sandbox-run';
  let btnText = '▶ Ejecutar';

  if (cargandoPyodide) {
    btnClass += ' cargando';
    btnText = '⚡ Cargando...';
  } else if (ejecutando) {
    btnClass += ' ejecutando-estado';
    btnText = '⏳ Ejecutando...';
  } else if (haEjecutado) {
    btnClass += ' ejecutado';
    btnText = '✔ Ejecutado';
  }

  return (
    <div className="interactive-code-cell">
      <div className="cell-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-panel)', padding: '10px 15px', borderBottom: '1px solid var(--border-color)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '1.2rem' }}>🐍</span>
          <span style={{ fontWeight: 'bold', color: 'var(--neon-green)', fontSize: '0.85rem', fontFamily: 'monospace', textShadow: '0 0 5px rgba(57, 255, 20, 0.2)' }}>
            Sandbox Python Interactivo
          </span>
        </div>
        <button 
          onClick={handleRun} 
          disabled={ejecutando || cargandoPyodide}
          className={btnClass}
        >
          {btnText}
        </button>
      </div>
      
      <div style={{ height: editorHeight, width: '100%', position: 'relative' }}>
        <Editor
          height="100%"
          width="100%"
          language="python"
          theme={theme === 'dark' ? 'vs-dark' : 'light'}
          value={code}
          onChange={(newVal) => {
            setCode(newVal);
            setHaEjecutado(false); // Reset executed state on modification
          }}
          options={{
            minimap: { enabled: false },
            lineNumbers: 'on',
            scrollBeyondLastLine: false,
            automaticLayout: true,
            fontSize: 13,
            fontFamily: 'Consolas, "Courier New", monospace',
            wordWrap: 'off',
            lineHeight: 20,
            scrollbar: {
              vertical: 'hidden',
              verticalScrollbarSize: 0,
              alwaysConsumeMouseWheel: false
            }
          }}
        />
      </div>

      <div className="cell-terminal" style={{ background: 'var(--test-case-bg)', padding: '12px 15px', borderTop: '1px solid var(--border-color)', minHeight: '60px', fontFamily: 'Consolas, monospace', fontSize: '0.85rem' }}>
        <div style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border-color)', paddingBottom: '5px', marginBottom: '8px', fontSize: '0.75rem', display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
          <span>SALIDA DE LA CONSOLA</span>
          {ejecutando && <span style={{ color: 'var(--neon-cyan)', animation: 'pulse 1s infinite' }}>● EJECUTANDO</span>}
        </div>
        {logs.length === 0 ? (
          <div style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>Sin ejecuciones previas... presiona Ejecutar para probar.</div>
        ) : (
          <pre style={{ margin: 0, whiteSpace: 'pre-wrap', color: 'var(--text-main)', lineHeight: '1.4' }}>
            {logs.map((log, idx) => {
              let color = 'var(--text-main)';
              if (log.startsWith('[ERROR]')) color = '#e74c3c';
              if (log.startsWith('[SISTEMA]')) color = 'var(--neon-cyan)';
              return <div key={idx} style={{ color }}>{log}</div>;
            })}
          </pre>
        )}
      </div>
    </div>
  );
};


const ContenidosRenderer = ({ text, pyodide, cargandoPyodide, errorPyodide, onRun, theme = 'dark' }) => {
  const blocks = parseMarkdownBlocks(text);
  
  if (blocks.length === 0) {
    return <div style={{ color: 'var(--text-muted)' }}>No hay contenidos adicionales para esta evaluación.</div>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
      {blocks.map((block, idx) => {
        switch (block.type) {
          case 'h1':
            return <h1 key={idx} style={{ color: 'var(--text-main)', marginTop: '20px', marginBottom: '10px', fontSize: '1.8rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px' }}>{renderInlineText(block.text)}</h1>;
          case 'h2':
            return <h2 key={idx} style={{ color: 'var(--neon-purple)', marginTop: '25px', marginBottom: '10px', fontSize: '1.4rem' }}>{renderInlineText(block.text)}</h2>;
          case 'h3':
            return <h3 key={idx} style={{ color: 'var(--neon-cyan)', marginTop: '20px', marginBottom: '8px', fontSize: '1.2rem' }}>{renderInlineText(block.text)}</h3>;
          case 'p':
            return <p key={idx} style={{ color: 'var(--text-muted)', lineHeight: '1.6', fontSize: '1.05rem', margin: '8px 0' }}>{renderInlineText(block.text)}</p>;
          case 'list':
            return (
              <ul key={idx} style={{ paddingLeft: '20px', color: 'var(--text-muted)', lineHeight: '1.6', fontSize: '1.05rem', margin: '8px 0' }}>
                {block.items.map((item, iIdx) => (
                  <li key={iIdx} style={{ marginBottom: '6px' }}>{renderInlineText(item)}</li>
                ))}
              </ul>
            );
          case 'code':
            if (block.lang.toLowerCase().includes('python') || block.lang.toLowerCase() === 'interactive') {
              return (
                <InteractiveCodeCell
                  key={idx}
                  initialCode={block.content}
                  pyodide={pyodide}
                  cargandoPyodide={cargandoPyodide}
                  errorPyodide={errorPyodide}
                  onRun={onRun}
                  theme={theme}
                />
              );
            }
            return (
              <pre key={idx} style={{ background: 'var(--test-case-bg)', padding: '15px', borderRadius: '6px', border: '1px solid var(--border-color)', overflowX: 'auto', fontFamily: 'Consolas, monospace', fontSize: '0.95rem' }}>
                <code style={{ color: 'var(--text-main)' }}>{block.content}</code>
              </pre>
            );
          case 'blockquote':
            if (block.calloutType === 'tip') {
              return (
                <div key={idx} style={{
                  borderLeft: '4px solid var(--neon-cyan)',
                  background: 'rgba(0, 240, 255, 0.02)',
                  boxShadow: 'inset 0 0 10px rgba(0, 240, 255, 0.05)',
                  padding: '15px 20px',
                  borderRadius: '4px',
                  margin: '15px 0',
                  display: 'flex',
                  gap: '15px',
                  alignItems: 'flex-start'
                }}>
                  <span style={{ fontSize: '1.4rem' }}>💡</span>
                  <div>
                    <strong style={{ display: 'block', color: 'var(--neon-cyan)', marginBottom: '5px', textTransform: 'uppercase', fontSize: '0.75rem', letterSpacing: '1px', fontWeight: 'bold' }}>Pistas y Buenas Prácticas</strong>
                    <div style={{ margin: 0, fontSize: '0.98rem', color: 'var(--text-main)', lineHeight: '1.5' }}>{renderInlineText(block.content)}</div>
                  </div>
                </div>
              );
            }
            if (block.calloutType === 'warning') {
              return (
                <div key={idx} style={{
                  borderLeft: '4px solid #f39c12',
                  background: 'rgba(243, 156, 18, 0.02)',
                  boxShadow: 'inset 0 0 10px rgba(243, 156, 18, 0.05)',
                  padding: '15px 20px',
                  borderRadius: '4px',
                  margin: '15px 0',
                  display: 'flex',
                  gap: '15px',
                  alignItems: 'flex-start'
                }}>
                  <span style={{ fontSize: '1.4rem' }}>⚠️</span>
                  <div>
                    <strong style={{ display: 'block', color: '#f39c12', marginBottom: '5px', textTransform: 'uppercase', fontSize: '0.75rem', letterSpacing: '1px', fontWeight: 'bold' }}>Casos de Borde y Alertas</strong>
                    <div style={{ margin: 0, fontSize: '0.98rem', color: 'var(--text-main)', lineHeight: '1.5' }}>{renderInlineText(block.content)}</div>
                  </div>
                </div>
              );
            }
            if (block.calloutType === 'science') {
              return (
                <div key={idx} style={{
                  borderLeft: '4px solid var(--neon-purple)',
                  background: 'rgba(188, 19, 254, 0.02)',
                  boxShadow: 'inset 0 0 10px rgba(188, 19, 254, 0.05)',
                  padding: '15px 20px',
                  borderRadius: '4px',
                  margin: '15px 0',
                  display: 'flex',
                  gap: '15px',
                  alignItems: 'flex-start'
                }}>
                  <span style={{ fontSize: '1.4rem' }}>🧪</span>
                  <div>
                    <strong style={{ display: 'block', color: 'var(--neon-purple)', marginBottom: '5px', textTransform: 'uppercase', fontSize: '0.75rem', letterSpacing: '1px', fontWeight: 'bold' }}>Explicación Científica Profunda</strong>
                    <div style={{ margin: 0, fontSize: '0.98rem', color: 'var(--text-main)', lineHeight: '1.5' }}>{renderInlineText(block.content)}</div>
                  </div>
                </div>
              );
            }
            return (
              <blockquote key={idx} style={{ borderLeft: '4px solid #555', padding: '10px 20px', margin: '15px 0', background: 'rgba(255, 255, 255, 0.01)', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                {renderInlineText(block.content)}
              </blockquote>
            );
          case 'details':
            return (
              <details key={idx} className="neon-details">
                <summary>
                  <span>{block.summary}</span>
                  <span className="details-arrow">▼</span>
                </summary>
                <div style={{ padding: '20px', borderTop: '1px solid var(--border-color)', background: 'var(--bg-dark)', fontSize: '1rem', color: 'var(--text-main)' }}>
                  <ContenidosRenderer text={block.content} pyodide={pyodide} cargandoPyodide={cargandoPyodide} errorPyodide={errorPyodide} onRun={onRun} theme={theme} />
                </div>
              </details>
            );
          case 'hr':
            return <hr key={idx} style={{ borderColor: 'var(--border-color)', margin: '20px 0' }} />;
          default:
            return null;
        }
      })}
    </div>
  );
};

function App() {
  const [pyodide, setPyodide] = useState(null);
  const [cargandoPyodide, setCargandoPyodide] = useState(false);
  const [errorPyodide, setErrorPyodide] = useState(null);

  const cargarPyodideEnCliente = async () => {
    if (pyodide) return pyodide;
    if (cargandoPyodide) return;
    
    setCargandoPyodide(true);
    try {
      if (!window.loadPyodide) {
        const script = document.createElement('script');
        script.src = "https://cdn.jsdelivr.net/pyodide/v0.25.0/full/pyodide.js";
        script.async = true;
        document.body.appendChild(script);
        
        await new Promise((resolve, reject) => {
          script.onload = resolve;
          script.onerror = () => reject(new Error("No se pudo cargar la librería Pyodide desde el CDN."));
        });
      }
      
      const pyInstance = await window.loadPyodide({
        indexURL: "https://cdn.jsdelivr.net/pyodide/v0.25.0/full/"
      });
      
      await pyInstance.runPythonAsync("print('Pyodide inicializado!')");
      setPyodide(pyInstance);
      setCargandoPyodide(false);
      return pyInstance;
    } catch (err) {
      console.error("Error al cargar Pyodide:", err);
      setErrorPyodide(err.message);
      setCargandoPyodide(false);
      return null;
    }
  };

  const [usuarioActual, setUsuarioActual] = useState(() => {
    const savedUser = localStorage.getItem('clearn_user');
    return savedUser ? JSON.parse(savedUser) : null;
  });

  useEffect(() => {
    if (usuarioActual) {
      localStorage.setItem('clearn_user', JSON.stringify(usuarioActual));
    } else {
      localStorage.removeItem('clearn_user');
    }
  }, [usuarioActual]);

  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('theme') || 'dark';
  });

  useEffect(() => {
    if (theme === 'light') {
      document.body.classList.add('light-mode');
    } else {
      document.body.classList.remove('light-mode');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const [vistaActual, setVistaActual] = useState('cursos');
  const [sandboxAbierto, setSandboxAbierto] = useState(false);
  const [menuCuentaAbierto, setMenuCuentaAbierto] = useState(false);
  
  const [modalAbierto, setModalAbierto] = useState(false);
  const [evaluacionAEditar, setEvaluacionAEditar] = useState(null);
  
  const [evaluaciones, setEvaluaciones] = useState([]);
  const tiposDisponibles = ["Interrogaciones", "Tareas", "Sets", "Actividades", "Compilados"];

  const abrirModalCrear = () => {
    setEvaluacionAEditar(null);
    setModalAbierto(true);
  };

  const abrirModalEditar = (evaluacion) => {
    setEvaluacionAEditar(evaluacion);
    setModalAbierto(true);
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



  const [codigoUltimoGuardado, setCodigoUltimoGuardado] = useState({});

  const sesionKey = `${evaluacionActivaId}-${preguntaActivaId}`;
  const codigoActual = sesiones[sesionKey]?.codigo ?? 'print("¡Hola BQ! Escribe tu código aquí...")';
  const consolaActual = sesiones[sesionKey]?.consola ?? 'Esperando ejecución...';
  const resultadosActuales = sesiones[sesionKey]?.resultados_tests ?? [];
  const codigoSinCambios = codigoUltimoGuardado[sesionKey] !== undefined && codigoActual === codigoUltimoGuardado[sesionKey];

  const [pestanaActiva, setPestanaActiva] = useState('instrucciones');
  const [archivoSoporteActivoIdx, setArchivoSoporteActivoIdx] = useState(0);
  const [testSeleccionado, setTestSeleccionado] = useState(0);
  const [historialAbierto, setHistorialAbierto] = useState(false);
  const [historialCodigos, setHistorialCodigos] = useState([]);
  const [inputPersonalizado, setInputPersonalizado] = useState("");
  const [ejecutandoPersonalizado, setEjecutandoPersonalizado] = useState(false);

  const cargarEvaluaciones = async () => {
    try {
      const apiUrl = process.env.REACT_APP_API_URL || "http://localhost:8000";
      const respuesta = await fetch(`${apiUrl}/evaluaciones`, {
        headers: { 'User-Id': usuarioActual.id }
      });
      if (respuesta.ok) {
        const datos = await respuesta.json();
        setEvaluaciones(datos);
      }
      
      const respTodos = await fetch(`${apiUrl}/codigo_guardado/todos`, {
        headers: { 'User-Id': usuarioActual.id }
      });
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
    if (usuarioActual) {
      cargarEvaluaciones();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [usuarioActual]);

  const cargarHistorial = async () => {
    try {
      const apiUrl = process.env.REACT_APP_API_URL || "http://localhost:8000";
      const resp = await fetch(`${apiUrl}/codigo_guardado/${evaluacionActivaId}/${preguntaActivaId}`, {
        headers: { 'User-Id': usuarioActual.id }
      });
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
        const apiUrl = process.env.REACT_APP_API_URL || "http://localhost:8000";
        const resp = await fetch(`${apiUrl}/codigo_guardado/${evaluacionActivaId}/${preguntaActivaId}`, {
          headers: { 'User-Id': usuarioActual.id }
        });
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [evaluacionActivaId, preguntaActivaId]);

  useEffect(() => {
    setArchivoSoporteActivoIdx(0);
    const evaluacionActual = evaluaciones.find(e => e.id === evaluacionActivaId);
    const preguntaActual = evaluacionActual?.preguntas?.find(p => p.id === preguntaActivaId);
    if ((!preguntaActual?.soporte || preguntaActual.soporte.length === 0) && pestanaActiva === 'soporte') {
      setPestanaActiva('instrucciones');
    }
  }, [preguntaActivaId, evaluacionActivaId, evaluaciones, pestanaActiva]);

  const guardarCodigoBackend = async (codigo = codigoActual, resultados = resultadosActuales, silently = false) => {
    try {
      const apiUrl = process.env.REACT_APP_API_URL || "http://localhost:8000";
      const resp = await fetch(`${apiUrl}/guardar_codigo`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'User-Id': usuarioActual.id
        },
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
      const apiUrl = process.env.REACT_APP_API_URL || "http://localhost:8000";
      const resp = await fetch(`${apiUrl}/ejecutar_personalizado`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          codigo: codigoActual,
          input_data: inputPersonalizado,
          id_evaluacion: evaluacionActivaId,
          id_pregunta: preguntaActivaId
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
      const apiUrl = process.env.REACT_APP_API_URL || "http://localhost:8000";
      const respuesta = await fetch(`${apiUrl}/ejecutar`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "User-Id": usuarioActual.id
        },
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
          <aside style={{ width: '250px', background: 'var(--bg-panel)', borderRight: '1px solid var(--border-color)', overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
            <div style={{ padding: '20px', borderBottom: '1px solid var(--border-color)' }}>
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
                  color: preguntaActivaId === 'contenidos' ? 'var(--text-main)' : 'var(--text-muted)',
                  transition: 'all 0.2s',
                  marginBottom: '10px',
                  borderBottom: '1px solid var(--border-color)'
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
                    color: preguntaActivaId === p.id ? 'var(--text-main)' : 'var(--text-muted)',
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
                  color: preguntaActivaId === 'revisar' ? 'var(--text-main)' : 'var(--text-muted)',
                  transition: 'all 0.2s',
                  marginTop: '10px',
                  borderTop: '1px solid var(--border-color)'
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
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
                <h1 style={{ color: 'var(--text-main)', margin: 0 }}>Contenidos y Material de Apoyo</h1>
                {!pyodide && (
                  <button 
                    onClick={cargarPyodideEnCliente}
                    disabled={cargandoPyodide}
                    style={{
                      background: 'rgba(0, 240, 255, 0.1)',
                      border: '1px solid var(--neon-cyan)',
                      color: 'var(--neon-cyan)',
                      padding: '8px 16px',
                      borderRadius: '5px',
                      cursor: cargandoPyodide ? 'not-allowed' : 'pointer',
                      fontSize: '0.85rem',
                      fontWeight: 'bold',
                      transition: 'all 0.2s',
                      boxShadow: '0 0 10px rgba(0, 240, 255, 0.1)'
                    }}
                  >
                    {cargandoPyodide ? '⏳ Preparando Python...' : '⚡ Pre-cargar Sandbox Python (Pyodide WASM)'}
                  </button>
                )}
                {pyodide && (
                  <span style={{ fontSize: '0.8rem', color: 'var(--neon-green)', fontWeight: 'bold', border: '1px solid rgba(57, 255, 20, 0.3)', padding: '5px 10px', borderRadius: '4px', background: 'rgba(57, 255, 20, 0.05)', fontFamily: 'monospace' }}>
                    ● Intérprete Python WASM Listo en Cliente
                  </span>
                )}
              </div>
              
              {errorPyodide && (
                <div style={{ background: 'rgba(231, 76, 60, 0.05)', border: '1px solid #e74c3c', color: '#e74c3c', padding: '15px', borderRadius: '6px', marginBottom: '20px', fontSize: '0.9rem' }}>
                  <strong>⚠️ Error al inicializar Pyodide WASM localmente:</strong> {errorPyodide}. Las celdas se ejecutarán con menor rapidez o fallarán.
                </div>
              )}

              <div style={{ background: 'var(--bg-panel)', borderRadius: '10px', padding: '30px', border: '1px solid var(--border-color)', lineHeight: '1.6', fontSize: '1.1rem', color: 'var(--text-main)' }}>
                <ContenidosRenderer 
                  text={evaluacionActual.contenido} 
                  pyodide={pyodide} 
                  cargandoPyodide={cargandoPyodide} 
                  errorPyodide={errorPyodide} 
                  onRun={cargarPyodideEnCliente} 
                  theme={theme}
                />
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
                    <div key={p.id} style={{ background: 'var(--bg-panel)', borderRadius: '10px', padding: '20px', border: '1px solid var(--border-color)' }}>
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
                  {evaluacionActual.contenido && (
                    <button onClick={() => setPestanaActiva('materia')} className={`btn-tab ${pestanaActiva === 'materia' ? 'activo' : ''}`} title="Materia Global"><BookOpen size={20}/></button>
                  )}
                  {preguntaActual?.soporte && preguntaActual.soporte.length > 0 && (
                    <button onClick={() => { setPestanaActiva('soporte'); setArchivoSoporteActivoIdx(0); }} className={`btn-tab ${pestanaActiva === 'soporte' ? 'activo' : ''}`} title="Archivos Soporte"><Files size={20}/></button>
                  )}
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
                    <h1 style={{ color: 'var(--text-main)', marginBottom: '15px' }}>{preguntaActual?.titulo || "Pregunta"}</h1>
                    <h3 style={{ color: 'var(--neon-purple)', marginBottom: '15px', textTransform: 'uppercase', fontSize: '0.75rem', letterSpacing: '1px', fontWeight: 'bold' }}>Objetivo</h3>
                    <div style={{ lineHeight: '1.6', fontSize: '1rem', color: 'var(--text-main)' }}>
                      <ContenidosRenderer 
                        text={preguntaActual?.objetivo} 
                        pyodide={pyodide} 
                        cargandoPyodide={cargandoPyodide} 
                        errorPyodide={errorPyodide} 
                        onRun={cargarPyodideEnCliente} 
                        theme={theme}
                      />
                    </div>
                  </>
                )}

                {pestanaActiva === 'materia' && evaluacionActual.contenido && (
                  <>
                    <h1 style={{ color: 'var(--text-main)', marginBottom: '20px' }}>Materia y Cuaderno de Apoyo</h1>
                    <div style={{ background: 'var(--bg-panel)', borderRadius: '10px', padding: '20px', border: '1px solid var(--border-color)', lineHeight: '1.6', fontSize: '1.1rem', color: 'var(--text-main)' }}>
                      <ContenidosRenderer 
                        text={evaluacionActual.contenido} 
                        pyodide={pyodide} 
                        cargandoPyodide={cargandoPyodide} 
                        errorPyodide={errorPyodide} 
                        onRun={cargarPyodideEnCliente} 
                        theme={theme}
                      />
                    </div>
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
                                <div style={{ display: 'flex', gap: '15px', background: 'var(--bg-panel-hover)', padding: '15px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                                  <div style={{ flex: 1, overflowX: 'auto' }}>
                                    <span style={{color: 'var(--text-muted)', display: 'block', marginBottom: '10px'}}>Output esperado</span>
                                    <div className="test-case-box" style={{ background: 'var(--test-case-bg)', color: 'var(--test-case-text)', minHeight: '80px' }}>
                                      {res.estado === 'pasado' ? caso.output : (
                                        <DiffViewer oldValue={caso.output} newValue={res.obtenido !== "" ? res.obtenido : ""} mode="expected" />
                                      )}
                                    </div>
                                  </div>
                                  <div style={{ flex: 1, overflowX: 'auto' }}>
                                    <span style={{color: 'var(--text-muted)', display: 'block', marginBottom: '10px'}}>Tu output</span>
                                    <div className="test-case-box" style={{ background: 'var(--test-case-bg)', color: 'var(--test-case-text)', minHeight: '80px' }}>
                                      {res.estado === 'pasado' ? caso.output : (
                                        <DiffViewer oldValue={caso.output} newValue={res.obtenido !== "" ? res.obtenido : ""} mode="obtained" />
                                      )}
                                    </div>
                                  </div>
                                </div>
                              ) : res && res.estado === 'error' ? (
                                <div style={{ background: 'var(--bg-panel-hover)', padding: '15px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                                  <span style={{color: '#e74c3c', display: 'block', marginBottom: '10px'}}>Error</span>
                                  <div className="test-case-box" style={{ color: '#e74c3c', background: 'var(--test-case-bg)', minHeight: '80px' }}>{res.error}</div>
                                </div>
                              ) : res && res.estado === 'timeout' ? (
                                <div style={{ background: 'var(--bg-panel-hover)', padding: '15px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                                  <span style={{color: '#9b59b6', display: 'block', marginBottom: '10px'}}>Timeout (Demasiado lento)</span>
                                  <div className="test-case-box" style={{ color: '#9b59b6', background: 'var(--test-case-bg)', minHeight: '80px' }}>
                                    El código tardó más de 1 segundo en ejecutarse. Esto suele ocurrir por un bucle infinito (while True) o por usar la función input() sin proporcionar la entrada correcta.
                                  </div>
                                </div>
                              ) : (
                                <div style={{ background: 'var(--bg-panel-hover)', padding: '15px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                                  <div style={{ display: 'flex', gap: '15px' }}>
                                    <div style={{ flex: 1, overflowX: 'auto' }}>
                                      <span style={{color: 'var(--text-muted)', display: 'block', marginBottom: '10px'}}>Output esperado</span>
                                      <div className="test-case-box" style={{ background: 'var(--test-case-bg)', color: 'var(--test-case-text)', minHeight: '80px' }}>{caso.output}</div>
                                    </div>
                                    <div style={{ flex: 1, overflowX: 'auto' }}>
                                      <span style={{color: 'var(--text-muted)', display: 'block', marginBottom: '10px'}}>Tu output</span>
                                      <div className="test-case-box" style={{ background: 'var(--test-case-bg)', minHeight: '80px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                                        (Ejecuta tu código)
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              )}

                              <h4 style={{ color: 'var(--text-main)', marginTop: '20px', marginBottom: '10px' }}>Input</h4>
                              <div className="test-case-box" style={{ background: 'var(--bg-panel-hover)', border: '1px solid var(--border-color)' }}>{caso.input || "(Vacío)"}</div>
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  </div>
                )}

                {pestanaActiva === 'soporte' && preguntaActual?.soporte && preguntaActual.soporte.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                    <h2 style={{ color: 'var(--neon-blue)', textShadow: '0 0 10px rgba(0, 240, 255, 0.3)', marginBottom: '5px' }}>Archivos Soporte</h2>
                    <p style={{ marginBottom: '15px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                      Estos archivos se encuentran en el mismo directorio que tu solución y pueden ser importados en tu código.
                    </p>
                    <div style={{ display: 'flex', flexGrow: 1, border: '1px solid var(--border-color)', borderRadius: '8px', overflow: 'hidden', minHeight: '300px' }}>
                      {/* Sidebar explorer */}
                      <div style={{ width: '180px', background: 'var(--bg-dark)', borderRight: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
                        <div style={{ padding: '10px', fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--text-muted)', borderBottom: '1px solid var(--border-color)', fontWeight: 'bold' }}>
                          📂 Archivos
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', padding: '5px', overflowY: 'auto' }}>
                          {preguntaActual.soporte.map((file, idx) => (
                            <button
                              key={idx}
                              onClick={() => setArchivoSoporteActivoIdx(idx)}
                              style={{
                                padding: '8px 10px',
                                textAlign: 'left',
                                background: archivoSoporteActivoIdx === idx ? 'var(--active-tab-bg)' : 'transparent',
                                color: archivoSoporteActivoIdx === idx ? 'var(--neon-cyan)' : 'var(--text-muted)',
                                border: 'none',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                fontSize: '0.85rem',
                                fontFamily: 'monospace',
                                transition: 'all 0.2s',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap'
                              }}
                              title={file.nombre}
                            >
                              📄 {file.nombre || `archivo_${idx + 1}.py`}
                            </button>
                          ))}
                        </div>
                      </div>
                      {/* Read-only Monaco Editor */}
                      <div style={{ flexGrow: 1, position: 'relative', height: '100%', background: 'var(--editor-bg)' }}>
                        <Editor
                          key={`${preguntaActivaId}-${archivoSoporteActivoIdx}`}
                          height="100%"
                          defaultLanguage="python"
                          theme={theme === 'dark' ? 'vs-dark' : 'light'}
                          value={preguntaActual.soporte[archivoSoporteActivoIdx]?.contenido || ""}
                          options={{
                            readOnly: true,
                            minimap: { enabled: false },
                            fontSize: 13,
                            wordWrap: "on",
                            automaticLayout: true,
                            domReadOnly: true
                          }}
                        />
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
                      <div style={{ background: 'var(--test-case-bg)', padding: '15px', borderRadius: '8px', border: '1px solid var(--border-color)', fontFamily: 'monospace', color: '#00f0ff', whiteSpace: 'pre-wrap', overflowY: 'auto' }}>
                        <span style={{color: 'var(--text-muted)', display: 'block', marginBottom: '10px'}}>Output de Consola:</span>
                        {consolaActual}
                      </div>
                    )}
                  </>
                )}
              </div>
            </section>
          )}

          <section className="panel-editor" style={{ width: pantallaCompleta ? '100%' : '50%', flexBasis: pantallaCompleta ? '100%' : '50%', flexGrow: 1, flexShrink: 0, display: 'flex', flexDirection: 'column', borderLeft: pantallaCompleta ? 'none' : '1px solid var(--border-color)', minWidth: 0 }}>
            <div className="editor-tab" style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-panel)', padding: '10px 20px', borderBottom: '1px solid var(--border-color)'}}>
              <span style={{ color: 'var(--text-main)', fontWeight: 'bold' }}>{preguntaActual?.nombre_archivo || 'code.py'} - Editor</span>
              
              <div style={{ display: 'flex', gap: '10px' }}>
                <button 
                  onClick={() => setPantallaCompleta(!pantallaCompleta)}
                  style={{
                    background: 'transparent', color: 'var(--text-muted)', border: '1px solid var(--border-color)', 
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
                theme={theme === 'dark' ? 'vs-dark' : 'light'}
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

  if (!usuarioActual) {
    return <LoginScreen onLogin={(user) => setUsuarioActual(user)} />;
  }

  return (
    <div className="app-container">
      <header className="navegacion-superior">
        <div 
          onClick={() => setVistaActual('cursos')} 
          style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', marginRight: '30px', gap: '12px' }}
        >
          <img 
            src="/logo192.png" 
            alt="BeyondQuest Logo" 
            className="logo-beyondquest" 
            style={{ width: '35px', height: '35px' }} 
          />
          <span className="logo-clearn" style={{ margin: 0 }}>BeyondQuest</span>
        </div>
        <div className="breadcrumb">
          <span className={vistaActual !== 'cursos' ? "breadcrumb-link" : ""} onClick={() => vistaActual !== 'cursos' && setVistaActual('cursos')}>Estudiante</span> 
          {vistaActual !== 'cursos' && <> {'>'} <span className={vistaActual === 'editor' ? "breadcrumb-link" : ""} onClick={() => vistaActual === 'editor' && setVistaActual('dashboard')}>{cursoActivo ? cursoActivo.nombre : 'Programación Avanzada'}</span> </>}
          {vistaActual === 'editor' && <> {'>'} <span>Resolviendo...</span> </>}
        </div>
        <div className="iconos-usuario" style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <button 
            onClick={() => setSandboxAbierto(!sandboxAbierto)}
            style={{
              background: 'transparent', border: '1px solid var(--text-muted)', 
              color: 'var(--text-main)', padding: '5px 10px', borderRadius: '5px', 
              cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px',
              fontWeight: 'bold'
            }}
            title="Abrir Sandbox"
          >
            {'>_'}
          </button>
          <button 
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            style={{
              background: 'transparent', 
              border: '1px solid var(--text-muted)', 
              color: 'var(--text-main)', 
              padding: '5px 8px', 
              borderRadius: '5px', 
              cursor: 'pointer', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              transition: 'all 0.2s ease'
            }}
            title={theme === 'dark' ? "Cambiar a Modo Claro" : "Cambiar a Modo Oscuro"}
          >
            {theme === 'dark' ? <Sun size={18} style={{ color: '#ffb300' }} /> : <Moon size={18} style={{ color: 'var(--neon-purple)' }} />}
          </button>
          <div style={{ position: 'relative' }}>
            <div 
              onClick={() => setMenuCuentaAbierto(!menuCuentaAbierto)}
              style={{
                display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer',
                background: 'var(--bg-panel-hover)', padding: '5px 15px', borderRadius: '20px',
                border: '1px solid var(--neon-cyan)', transition: 'all 0.3s'
              }}
            >
              {usuarioActual.picture ? (
                <img src={usuarioActual.picture} alt="Avatar" style={{ width: '30px', height: '30px', borderRadius: '50%' }} />
              ) : (
                <div style={{ width: '30px', height: '30px', borderRadius: '50%', background: 'var(--neon-purple)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', color: 'white' }}>
                  {usuarioActual.name ? usuarioActual.name.charAt(0).toUpperCase() : 'U'}
                </div>
              )}
              <span style={{ color: 'var(--text-main)', fontWeight: 'bold' }}>{usuarioActual.name || 'Usuario'}</span>
              <span style={{ color: 'var(--neon-cyan)', fontSize: '0.8rem' }}>▼</span>
            </div>
            
            {menuCuentaAbierto && (
              <div style={{
                position: 'absolute', top: '100%', right: '0', marginTop: '10px',
                background: 'var(--bg-panel)', border: '1px solid var(--border-color)', borderRadius: '10px',
                boxShadow: '0 5px 20px rgba(0,0,0,0.5)', minWidth: '200px', zIndex: 1000,
                overflow: 'hidden'
              }}>
                <div style={{ padding: '15px', borderBottom: '1px solid var(--border-color)' }}>
                  <p style={{ margin: '0 0 5px 0', fontWeight: 'bold', color: 'var(--text-main)' }}>{usuarioActual.name}</p>
                  <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)', wordBreak: 'break-all' }}>{usuarioActual.email}</p>
                </div>
                <button 
                  onClick={() => {
                    setUsuarioActual(null);
                    setMenuCuentaAbierto(false);
                  }}
                  style={{
                    width: '100%', background: 'transparent', border: 'none', color: '#e74c3c',
                    padding: '12px 15px', textAlign: 'left', cursor: 'pointer', fontWeight: 'bold',
                    transition: 'background 0.2s'
                  }}
                  onMouseOver={(e) => e.currentTarget.style.background = 'rgba(231, 76, 60, 0.1)'}
                  onMouseOut={(e) => e.currentTarget.style.background = 'transparent'}
                >
                  Cerrar Sesión
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {vistaActual === 'cursos' && renderPantallaCursos()}
      {vistaActual === 'dashboard' && renderPantallaDashboard()}
      {vistaActual === 'editor' && renderPantallaEditor()}

      <EvaluacionModal
        modalAbierto={modalAbierto} setModalAbierto={setModalAbierto}
        evaluacionAEditar={evaluacionAEditar}
        cursoActivo={cursoActivo}
        cargarEvaluaciones={cargarEvaluaciones}
        tiposDisponibles={tiposDisponibles}
        usuarioActual={usuarioActual}
      />
      
      <SandboxTerminal abierto={sandboxAbierto} onClose={() => setSandboxAbierto(false)} theme={theme} />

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