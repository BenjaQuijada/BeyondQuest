import React, { useState } from 'react';
import './App.css';

// Datos simulados basados en tu imagen
const DATOS_CURSO = {
  interrogaciones: [
    { id: 1, titulo: "I1", fecha: "Cerrado | cerró el 25-04-2026", estado: "Enviada", porcentaje: "66%", claseEstado: "estado-enviada" },
    { id: 2, titulo: "I1 Test Cases Públicos", fecha: "Cerrado | cerró el 31-12-2026", estado: "Completada", porcentaje: "100%", claseEstado: "estado-completada" },
  ],
  tareas: [
    { id: 3, titulo: "Tarea 1 - Algoritmos", fecha: "Disponible hasta 15-05-2026", estado: "Pendiente", porcentaje: "-%", claseEstado: "estado-pendiente" }
  ]
};

function App() {
  // Estado para controlar qué pantalla vemos: 'cursos' | 'dashboard' | 'editor'
  const [vistaActual, setVistaActual] = useState('cursos');

  // Estados del editor (los que ya teníamos)
  const [ejercicioActivo, setEjercicioActivo] = useState(1);
  const [codigo, setCodigo] = useState('print("Modo editor activado")');
  const [consola, setConsola] = useState("Esperando ejecución...");

  // --- COMPONENTE: PANTALLA 1 (SELECCIÓN DE CURSO) ---
  const PantallaCursos = () => (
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

  // --- COMPONENTE: PANTALLA 2 (DASHBOARD) ---
  const PantallaDashboard = () => (
    <div className="dashboard-contenedor">
      <div className="header-dashboard">
        <h1 className="titulo-pantalla" style={{ marginBottom: 0 }}>Evaluaciones</h1>
        <button className="btn-crear">+ Crear Evaluación</button>
      </div>

      <div className="seccion-evaluaciones">
        <div className="cabecera-seccion">
          <span>Interrogaciones</span>
          <span>{DATOS_CURSO.interrogaciones.length}</span>
        </div>
        {DATOS_CURSO.interrogaciones.map(item => (
          <div key={item.id} className="item-evaluacion" onClick={() => setVistaActual('editor')}>
            <div className="item-info">
              <h3>{item.titulo}</h3>
              <p>{item.fecha}</p>
            </div>
            <div className="item-estado">
              <span className={`badge-estado ${item.claseEstado}`}>✓ {item.estado}</span>
              <div className="circulo-nota">{item.porcentaje}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="seccion-evaluaciones">
        <div className="cabecera-seccion">
          <span>Tareas</span>
          <span>{DATOS_CURSO.tareas.length}</span>
        </div>
        {DATOS_CURSO.tareas.map(item => (
          <div key={item.id} className="item-evaluacion" onClick={() => setVistaActual('editor')}>
            <div className="item-info">
              <h3>{item.titulo}</h3>
              <p>{item.fecha}</p>
            </div>
            <div className="item-estado">
              <span className={`badge-estado ${item.claseEstado}`}>! {item.estado}</span>
              <div className="circulo-nota">{item.porcentaje}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  // --- COMPONENTE: PANTALLA 3 (EDITOR DE CÓDIGO) ---
  const PantallaEditor = () => (
    <div className="contenedor-principal">
      {/* ... (Aquí va el código del panel izquierdo y derecho que ya armamos antes) ... */}
      <div style={{ padding: '40px', color: 'white', flexGrow: 1 }}>
        <button
          onClick={() => setVistaActual('dashboard')}
          style={{ marginBottom: '20px', padding: '10px', background: 'transparent', color: 'var(--neon-cyan)', border: '1px solid var(--neon-cyan)', cursor: 'pointer' }}
        >
          🡨 Volver al Dashboard
        </button>
        <h2>Área de Código (Simulada para prueba de navegación)</h2>
      </div>
    </div>
  );

  return (
    <div className="app-container">
      {/* NAVEGACIÓN SUPERIOR GLOBAL */}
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

      {/* RENDERIZADO CONDICIONAL: Muestra la pantalla según el estado */}
      {vistaActual === 'cursos' && <PantallaCursos />}
      {vistaActual === 'dashboard' && <PantallaDashboard />}
      {vistaActual === 'editor' && <PantallaEditor />}
    </div>
  );
}

export default App;