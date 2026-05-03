import React from 'react';

const HistorialModal = ({ 
  historialAbierto, setHistorialAbierto, historialCodigos,
  evaluacionActivaId, preguntaActivaId,
  setCodigoUltimoGuardado, setSesiones, codigoActual,
  guardarCodigoBackend
}) => {
  if (!historialAbierto) return null;

  return (
    <div className="modal-overlay" onClick={() => setHistorialAbierto(false)}>
      <div className="modal-contenido" style={{ maxWidth: '600px' }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Historial de Entregas</h2>
          <button className="btn-cerrar" onClick={() => setHistorialAbierto(false)}>✕</button>
        </div>
        <div className="modal-body" style={{ maxHeight: '400px', overflowY: 'auto' }}>
          {historialCodigos.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', textAlign: 'center' }}>No hay entregas guardadas para esta pregunta.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              {[...historialCodigos].reverse().map((entrega, idx) => {
                const results = entrega.resultados_tests || [];
                const tieneResultados = results.length > 0;
                let puntajeTotal = null;
                if (tieneResultados) {
                  const pasados = results.filter(r => r.estado === 'pasado').length;
                  puntajeTotal = Math.round((pasados / results.length) * 100);
                }

                return (
                  <div key={idx} style={{ background: 'rgba(255,255,255,0.02)', padding: '15px', borderRadius: '8px', border: '1px solid #333' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                      <span style={{ fontWeight: 'bold', color: 'var(--text-main)' }}>{entrega.fecha}</span>
                      <button 
                        onClick={() => {
                          if(window.confirm("¿Restaurar este código? Sobrescribirá tu editor actual.")) {
                            const key = `${evaluacionActivaId}-${preguntaActivaId}`;
                            setCodigoUltimoGuardado(prev => ({...prev, [key]: entrega.codigo}));
                            setSesiones(prev => ({
                              ...prev,
                              [key]: {
                                ...(prev[key] || { consola: 'Esperando ejecución...' }),
                                codigo: entrega.codigo,
                                resultados_tests: entrega.resultados_tests || []
                              }
                            }));
                            guardarCodigoBackend(entrega.codigo, entrega.resultados_tests || [], true);
                            setHistorialAbierto(false);
                          }
                        }}
                        style={{ background: 'transparent', color: 'var(--neon-purple)', border: '1px solid var(--neon-purple)', padding: '5px 10px', borderRadius: '5px', cursor: 'pointer', fontSize: '0.8rem' }}
                      >
                        Restaurar
                      </button>
                    </div>
                    {tieneResultados ? (
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px', fontSize: '0.85rem' }}>
                          <span style={{ color: puntajeTotal === 100 ? '#2ecc71' : 'var(--text-muted)' }}>Puntaje: {puntajeTotal} / 100</span>
                        </div>
                        <div style={{ width: '100%', height: '8px', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: '4px', display: 'flex', overflow: 'hidden' }}>
                          <div style={{ width: `${(results.filter(r => r.estado === 'pasado').length / results.length) * 100}%`, backgroundColor: '#2ecc71' }}></div>
                          <div style={{ width: `${(results.filter(r => r.estado === 'fallado').length / results.length) * 100}%`, backgroundColor: '#e74c3c' }}></div>
                          <div style={{ width: `${(results.filter(r => r.estado === 'error').length / results.length) * 100}%`, backgroundColor: '#f1c40f' }}></div>
                        </div>
                      </div>
                    ) : (
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Sin ejecución de tests (código guardado manualmente)</span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default HistorialModal;
