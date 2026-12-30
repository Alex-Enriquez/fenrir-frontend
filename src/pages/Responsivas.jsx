import { useState, useEffect } from 'react'
import axios from 'axios'
import { Plus, FileText, Trash2, Search, PenTool } from '../ui/icons'
import Modal from '../components/Modal'
import AccesoDenegado from '../components/AccesoDenegado'
import ResponsivaForm from '../components/ResponsivaForm'
import FirmarResponsiva from '../components/FirmarResponsiva'
import ConfirmDialog from '../components/ConfirmDialog'
import Toast from '../components/Toast'
import { API_URL } from '../config'

const estadosFirma = {
  sin_firmar: { texto: 'Sin firmar', bg: 'var(--campo-borde)', color: 'var(--texto-claro)' },
  parcial: { texto: 'Falta una firma', bg: 'var(--aviso-bg)', color: 'var(--acento-texto)' },
  firmada: { texto: 'Firmada', bg: 'var(--exito-bg)', color: 'var(--exito-texto)' },
}

function EstadoFirma({ estado }) {
  const e = estadosFirma[estado] || estadosFirma.sin_firmar
  return <span style={{ backgroundColor: e.bg, color: e.color, padding: '0.25rem 0.65rem', borderRadius: '999px', fontSize: '0.8rem', fontWeight: 600, whiteSpace: 'nowrap' }}>{e.texto}</span>
}

function Responsivas() {
  const [responsivas, setResponsivas] = useState([])
  const [empleados, setEmpleados] = useState([])
  const [equipos, setEquipos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)
  const [busqueda, setBusqueda] = useState('')
  const [toast, setToast] = useState(null)

  const [modalAbierto, setModalAbierto] = useState(false)
  const [responsivaAEliminar, setResponsivaAEliminar] = useState(null)
  const [idFirma, setIdFirma] = useState(null)   // responsiva abierta en la ventana de firma

  const mostrarToast = (mensaje, tipo = 'error') => setToast({ mensaje, tipo, key: Date.now() })

  const cargarDatos = () => {
    setCargando(true)
    Promise.all([
      axios.get(`${API_URL}/responsivas/`),
      axios.get(`${API_URL}/empleados/`),
      axios.get(`${API_URL}/equipos/`),
    ]).then(([respRes, empRes, eqRes]) => {
      setResponsivas(respRes.data)
      setEmpleados(empRes.data)
      setEquipos(eqRes.data)
      setCargando(false)
    }).catch(err => {
      if (err.response?.status === 403) {
        setError('No tienes permisos de administrador para ver esta sección.')
      }
      console.error(err)
      setCargando(false)
    })
  }

  useEffect(() => { cargarDatos() }, [])

  const handleCrear = (form) => {
    return axios.post(`${API_URL}/responsivas/`, form)
      .then(res => {
        setModalAbierto(false)
        setResponsivas(prev => [res.data, ...prev])
        setIdFirma(res.data.id)     // al crearla se abre directo la ventana para firmar (se puede cerrar y firmar después)
        mostrarToast('Responsiva generada correctamente.', 'exito')
      })
      .catch(err => {
        console.error(err.response?.data || err)
        mostrarToast('No se pudo generar la responsiva.')
      })
  }

  const confirmarEliminar = () => {
    if (!responsivaAEliminar) return
    axios.delete(`${API_URL}/responsivas/${responsivaAEliminar.id}/`)
      .then(() => { setResponsivaAEliminar(null); cargarDatos(); mostrarToast('Responsiva eliminada.', 'exito') })
      .catch(err => { setResponsivaAEliminar(null); mostrarToast(err.response?.data?.detail || 'No se pudo eliminar.') })
  }

  const verPdf = (id) => {
    axios.get(`${API_URL}/responsivas/${id}/pdf/`, { responseType: 'blob' })
      .then((res) => {
        const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }))
        window.open(url, '_blank')
      })
      .catch(() => mostrarToast('No se pudo abrir el PDF.'))
  }

  const actualizarResponsiva = (data) => setResponsivas(prev => prev.map(x => (x.id === data.id ? data : x)))
  const responsivaFirma = responsivas.find(x => x.id === idFirma)

  const responsivasFiltradas = responsivas.filter(r => {
    const texto = busqueda.trim().toLowerCase()
    return !texto || [r.folio, r.empleado_nombre, r.quien_entrega].some(c => (c || '').toLowerCase().includes(texto))
  })

  if (cargando) return <p>Cargando...</p>
  if (error) return <AccesoDenegado mensaje={error} />

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
        <h1 style={{ color: 'var(--acento-texto)', margin: 0 }}>Responsivas</h1>
        <button
          onClick={() => setModalAbierto(true)}
          style={{
            display: 'flex', alignItems: 'center', gap: '0.5rem',
            backgroundColor: 'var(--accion)', color: 'var(--sobre-accion)', border: 'none',
            padding: '0.6rem 1.1rem', borderRadius: '8px', fontWeight: 'bold', fontSize: '0.95rem',
          }}
        >
          <Plus size={18} /> Nueva responsiva
        </button>
      </div>

      <div style={{ position: 'relative', marginBottom: '1.5rem' }}>
        <Search size={17} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--texto-4)' }} />
        <input
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar por folio, empleado o quien entrega..."
          style={{
            width: '100%', padding: '0.65rem 1rem 0.65rem 2.5rem', borderRadius: '10px',
            border: '1px solid var(--campo-borde)', backgroundColor: 'var(--campo-bg-2)',
            color: 'var(--texto-claro)', fontSize: '0.9rem', boxSizing: 'border-box',
          }}
        />
      </div>

      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Folio</th>
              <th>Empleado</th>
              <th>Fecha</th>
              <th>Quien entrega</th>
              <th>Artículos</th>
              <th>Firma</th>
              <th style={{ textAlign: 'right' }}>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {responsivasFiltradas.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', color: 'var(--texto-4)', padding: '2rem' }}>
                  <FileText size={24} style={{ marginBottom: '0.5rem', opacity: 0.5, display: 'block', margin: '0 auto 0.5rem' }} />
                  No hay responsivas generadas todavía.
                </td>
              </tr>
            ) : (
              responsivasFiltradas.map((r, i) => (
                <tr key={r.id} style={{ backgroundColor: i % 2 === 1 ? 'rgba(var(--velo-rgb), 0.015)' : 'transparent' }}>
                  <td className="fx-mono">{r.folio}</td>
                  <td>{r.empleado_nombre}</td>
                  <td>{r.fecha}</td>
                  <td>{r.quien_entrega}</td>
                  <td>{r.items?.length || 0}</td>
                  <td><EstadoFirma estado={r.estado_firma} /></td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                      <button
                        onClick={() => setIdFirma(r.id)}
                        title={r.estado_firma === 'firmada' ? 'Ver firmas' : 'Firmar'}
                        style={{ background: 'var(--exp-bg)', border: 'none', borderRadius: '6px', padding: '0.4rem', color: 'var(--exp-texto)', display: 'flex' }}
                      >
                        <PenTool size={16} />
                      </button>
                      <button
                        onClick={() => verPdf(r.id)}
                        title="Ver PDF"
                        style={{ background: 'var(--edit-bg)', border: 'none', borderRadius: '6px', padding: '0.4rem', color: 'var(--edit-texto)', display: 'flex' }}
                      >
                        <FileText size={16} />
                      </button>
                      <button
                        onClick={() => setResponsivaAEliminar(r)}
                        disabled={r.bloqueada}
                        title={r.bloqueada ? 'Ya tiene firmas: para corregirla, anula las firmas con un motivo' : 'Eliminar'}
                        style={{ background: 'var(--peligro-bg)', border: 'none', borderRadius: '6px', padding: '0.4rem', color: 'var(--peligro-texto)', display: 'flex', opacity: r.bloqueada ? 0.35 : 1, cursor: r.bloqueada ? 'not-allowed' : 'pointer' }}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Modal isOpen={modalAbierto} onClose={() => setModalAbierto(false)} title="Nueva responsiva">
        <ResponsivaForm empleados={empleados} equipos={equipos} onSubmit={handleCrear} onCancel={() => setModalAbierto(false)} />
      </Modal>

      <Modal isOpen={!!responsivaFirma} onClose={() => setIdFirma(null)} title={responsivaFirma ? `Firmar ${responsivaFirma.folio}` : 'Firmar'}>
        {responsivaFirma && (
          <FirmarResponsiva
            responsiva={responsivaFirma} esAdmin
            onActualizada={actualizarResponsiva} onAviso={mostrarToast} onCerrar={() => setIdFirma(null)}
          />
        )}
      </Modal>

      <ConfirmDialog
        isOpen={!!responsivaAEliminar}
        title="¿Eliminar esta responsiva?"
        message={responsivaAEliminar ? `Se eliminará el folio ${responsivaAEliminar.folio}. Esta acción no se puede deshacer.` : ''}
        onConfirm={confirmarEliminar}
        onCancel={() => setResponsivaAEliminar(null)}
      />

      <Toast key={toast?.key} mensaje={toast?.mensaje} tipo={toast?.tipo} onClose={() => setToast(null)} />
    </div>
  )
}

export default Responsivas
