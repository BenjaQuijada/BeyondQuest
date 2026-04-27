import React from 'react';

const CursoModal = ({ 
  modalCursoAbierto, setModalCursoAbierto, 
  cursoEditando, setCursoEditando, 
  eliminarCurso, cursos, setCursos 
}) => {
  if (!modalCursoAbierto || !cursoEditando) return null;

  return (
    <div className="modal-overlay" onClick={() => setModalCursoAbierto(false)}>
      <div className="modal-contenido" style={{ maxWidth: '400px' }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Editar Curso</h2>
          <button className="btn-cerrar" onClick={() => setModalCursoAbierto(false)}>✕</button>
        </div>
        <div className="modal-body">
            <div className="form-group">
              <label>Nombre del curso</label>
              <input className="input-neon" value={cursoEditando.nombre} onChange={e => setCursoEditando({...cursoEditando, nombre: e.target.value})} />
            </div>
            <div className="form-group">
              <label>Sigla</label>
              <input className="input-neon" value={cursoEditando.sigla} onChange={e => setCursoEditando({...cursoEditando, sigla: e.target.value})} />
            </div>
        </div>
        <div className="modal-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <button onClick={() => eliminarCurso(cursoEditando.id)} style={{ background: 'transparent', border: '1px solid #e74c3c', color: '#e74c3c', padding: '8px 15px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}>
              🗑 Eliminar Curso
            </button>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button className="btn-secundario" onClick={() => setModalCursoAbierto(false)}>Cancelar</button>
              <button className="btn-crear" onClick={() => {
                setCursos(cursos.map(c => c.id === cursoEditando.id ? cursoEditando : c));
                setModalCursoAbierto(false);
              }}>Guardar</button>
            </div>
        </div>
      </div>
    </div>
  );
};

export default CursoModal;
