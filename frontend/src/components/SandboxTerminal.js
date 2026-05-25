import React, { useState } from 'react';
import Editor from '@monaco-editor/react';

const SandboxTerminal = ({ abierto, onClose, theme = 'dark' }) => {
  const [codigo, setCodigo] = useState('print("Probando el Sandbox...")');
  const [inputData, setInputData] = useState('');
  const [outputData, setOutputData] = useState('');
  const [ejecutando, setEjecutando] = useState(false);
  const [pestana, setPestana] = useState('codigo'); // codigo, input, output

  if (!abierto) return null;

  const ejecutarCodigo = async () => {
    setEjecutando(true);
    setPestana('output');
    setOutputData('Ejecutando...');

    try {
      const apiUrl = process.env.REACT_APP_API_URL || "http://localhost:8000";
      const resp = await fetch(`${apiUrl}/ejecutar_personalizado`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          codigo: codigo,
          input_data: inputData
        })
      });
      const datos = await resp.json();
      
      if (datos.status === "completado" || datos.status === "error_codigo") {
        setOutputData(datos.salida + (datos.errores ? "\nErrores:\n" + datos.errores : ""));
      } else {
        setOutputData(`Error del servidor:\n${datos.mensaje}`);
      }
    } catch (e) {
      setOutputData('Error de conexión con el backend.');
    }
    setEjecutando(false);
  };

  return (
    <div style={{
      position: 'fixed',
      top: '70px',
      right: '20px',
      width: '600px',
      height: '500px',
      backgroundColor: 'var(--bg-panel)',
      border: '1px solid var(--border-color)',
      borderRadius: '10px',
      boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
      display: 'flex',
      flexDirection: 'column',
      zIndex: 1000,
      overflow: 'hidden'
    }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '10px 20px',
        backgroundColor: 'var(--bg-dark)',
        borderBottom: '1px solid var(--border-color)',
        cursor: 'move'
      }}>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <span style={{ color: 'var(--neon-purple)', fontWeight: 'bold' }}>{'>>'}</span>
          <span style={{ color: 'var(--text-main)', fontWeight: 'bold' }}>Sandbox</span>
        </div>
        
        <div style={{ display: 'flex', gap: '5px' }}>
          <button 
            onClick={() => setPestana('codigo')} 
            style={{ 
              background: pestana === 'codigo' ? 'var(--active-tab-bg)' : 'transparent', 
              border: pestana === 'codigo' ? '1px solid var(--neon-cyan)' : '1px solid transparent', 
              color: pestana === 'codigo' ? 'var(--neon-cyan)' : 'var(--text-muted)', 
              padding: '5px 15px', borderRadius: '5px', cursor: 'pointer',
              fontWeight: 'bold',
              transition: 'all 0.2s ease'
            }}
          >Código</button>
          <button 
            onClick={() => setPestana('input')} 
            style={{ 
              background: pestana === 'input' ? 'var(--active-tab-bg)' : 'transparent', 
              border: pestana === 'input' ? '1px solid var(--neon-cyan)' : '1px solid transparent', 
              color: pestana === 'input' ? 'var(--neon-cyan)' : 'var(--text-muted)', 
              padding: '5px 15px', borderRadius: '5px', cursor: 'pointer',
              fontWeight: 'bold',
              transition: 'all 0.2s ease'
            }}
          >Input</button>
          <button 
            onClick={() => setPestana('output')} 
            style={{ 
              background: pestana === 'output' ? 'var(--active-tab-bg)' : 'transparent', 
              border: pestana === 'output' ? '1px solid var(--neon-cyan)' : '1px solid transparent', 
              color: pestana === 'output' ? 'var(--neon-cyan)' : 'var(--text-muted)', 
              padding: '5px 15px', borderRadius: '5px', cursor: 'pointer',
              fontWeight: 'bold',
              transition: 'all 0.2s ease'
            }}
          >Output</button>
        </div>

        <button onClick={onClose} style={{ background: 'transparent', border: 'none', color: '#e74c3c', fontSize: '1.2rem', cursor: 'pointer', fontWeight: 'bold' }}>✕</button>
      </div>

      {/* Content */}
      <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {pestana === 'codigo' && (
          <div style={{ flexGrow: 1, position: 'relative' }}>
            <Editor
              height="100%"
              defaultLanguage="python"
              theme={theme === 'dark' ? 'vs-dark' : 'light'}
              value={codigo}
              onChange={(value) => setCodigo(value || '')}
              options={{ minimap: { enabled: false }, fontSize: 14 }}
            />
            <button 
              onClick={ejecutarCodigo}
              disabled={ejecutando}
              style={{
                position: 'absolute', bottom: '20px', right: '20px', zIndex: 10,
                background: ejecutando ? '#555' : 'var(--neon-purple)', 
                color: 'white', border: 'none', padding: '10px 20px', borderRadius: '5px', 
                cursor: ejecutando ? 'not-allowed' : 'pointer', fontWeight: 'bold',
                boxShadow: '0 4px 15px rgba(0,0,0,0.15)'
              }}
            >
              {ejecutando ? 'Ejecutando...' : '▶ Ejecutar'}
            </button>
          </div>
        )}
        
        {pestana === 'input' && (
          <div style={{ flexGrow: 1, padding: '20px', display: 'flex', flexDirection: 'column', background: 'var(--bg-panel)' }}>
            <p style={{ color: 'var(--text-muted)', marginBottom: '10px' }}>Ingresa la entrada estándar (stdin):</p>
            <textarea
              value={inputData}
              onChange={(e) => setInputData(e.target.value)}
              style={{
                flexGrow: 1, background: 'var(--input-bg)', border: '1px solid var(--border-color)', 
                color: 'var(--text-main)', padding: '15px', borderRadius: '5px', 
                fontFamily: 'monospace', resize: 'none', outline: 'none'
              }}
              placeholder="Escribe el input aquí..."
            />
          </div>
        )}
        
        {pestana === 'output' && (
          <div style={{ flexGrow: 1, padding: '20px', display: 'flex', flexDirection: 'column', background: 'var(--bg-panel)' }}>
            <p style={{ color: 'var(--text-muted)', marginBottom: '10px' }}>Salida de ejecución:</p>
            <div style={{
              flexGrow: 1, background: 'var(--test-case-bg)', border: '1px solid var(--border-color)', 
              color: 'var(--neon-cyan)', padding: '15px', borderRadius: '5px', 
              fontFamily: 'monospace', whiteSpace: 'pre-wrap', overflowY: 'auto'
            }}>
              {outputData || <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>El output aparecerá aquí...</span>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SandboxTerminal;
