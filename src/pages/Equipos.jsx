import { useState, useEffect, useMemo } from 'react'
import axios from 'axios'
import { useSearchParams } from 'react-router-dom'
import { Plus, Pencil, Trash2, Search, ArrowUpDown, Laptop, Monitor as MonitorIcon, Server, HelpCircle, Download, Printer, Tablet, Display, Smartphone, Phone, LayoutGrid, List, Eye } from '../ui/icons'
import Modal from '../components/Modal'
import EquipoForm from '../components/EquipoForm'
import ConfirmDialog from '../components/ConfirmDialog'
import FichaEquipo from '../components/FichaEquipo'
import { descargarArchivo } from '../utils/descargarArchivo'
import ImportarExcelForm from '../components/ImportarExcelForm'
import { API_URL } from '../config'
import { mensajeServidor } from '../ui/mensajes'
import { ESTADO_NOMBRE } from '../ui/estados'
import { urlFoto } from '../utils/urlFoto'

const badgeColors = {
  disponible: { bg: 'var(--exito-bg)', color: 'var(--exito-texto)' },
  asignado: { bg: 'var(--info-bg-2)', color: 'var(--info-texto)' },
  reparacion: { bg: 'var(--aviso-bg)', color: 'var(--acento-texto)' },
  baja: { bg: 'var(--peligro-bg-2)', color: 'var(--peligro-texto)' },
}

const filtros = [
  { key: 'todos', label: 'Todos' },
  { key: 'disponible', label: 'Disponibles' },
  { key: 'asignado', label: 'Asignados' },
  { key: 'reparacion', label: 'Mantenimiento' },
  { key: 'baja', label: 'De baja' },
]

// Ícono por categoría (se busca por palabra, así "PC de escritorio" o "Teléfono IP" también tienen el suyo)
const iconosCategoria = [
  [/laptop|port[aá]til|notebook/, Laptop],
  [/escritorio|^pc\b|computadora|all.?in.?one/, MonitorIcon],
  [/monitor|pantalla/, Display],
  [/celular|smartphone|m[oó]vil/, Smartphone],
  [/tablet/, Tablet],
  [/impresora|printer/, Printer],
  [/tel[eé]fono/, Phone],
  [/servidor|server/, Server],
]

function IconoCategoria({ nombre, size = 15 }) {
  const key = (nombre || '').toLowerCase()
  const Icon = (iconosCategoria.find(([patron]) => patron.test(key)) || [null, HelpCircle])[1]
  return <Icon size={size} color="#8892AB" />
}

function EstadoBadge({ estado }) {
  const style = badgeColors[estado] || { bg: 'var(--campo-borde)', color: 'var(--texto-claro)' }
  return (
    <span style={{
      backgroundColor: style.bg, color: style.color,
      padding: '0.25rem 0.65rem', borderRadius: '999px',
      fontSize: '0.8rem', fontWeight: 600, textTransform: 'capitalize',
    }}>
      {ESTADO_NOMBRE[estado] || estado}
    </span>
  )
}

function Responsable({ equipo }) {
  if (equipo.responsable) return <span>{equipo.responsable}</span>
  if (equipo.estado === 'baja') return <span style={{ color: 'var(--texto-5)' }}>—</span>
  return <span style={{ color: 'var(--texto-4)', fontStyle: 'italic' }}>Sin responsable</span>
}

// Foto del equipo; si no tiene (o no carga) se muestra el ícono de su categoría
function FotoEquipo({ equipo, tamano, ancho = '100%', alto }) {
  const [fallo, setFallo] = useState(false)
  const src = equipo.foto_url && !fallo ? urlFoto(equipo.foto_url) : ''
  const caja = { width: ancho, height: alto, borderRadius: '8px', overflow: 'hidden', background: 'var(--campo-bg-2)', border: '1px solid var(--campo-borde)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }
  return (
    <div style={caja}>
      {src
        ? <img src={src} alt={`${equipo.marca} ${equipo.modelo}`} loading="lazy" onError={() => setFallo(true)} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
        : <span style={{ opacity: 0.8, display: 'flex' }}><IconoCategoria nombre={equipo.categoria_nombre} size={tamano} /></span>}
    </div>
  )
}

function iniciales(nombre) {
  return (nombre || '').split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0].toUpperCase()).join('')
}

function TarjetaEquipo({ equipo, onVer, onEditar, onEliminar }) {
  const botonAccion = (fondo, color) => ({ background: fondo, border: 'none', borderRadius: '6px', padding: '0.4rem', color, display: 'flex' })
  return (
    <div className="card eq-card">
      <div className="eq-foto" onClick={() => onVer(equipo)} style={{ cursor: 'pointer' }} title="Ver ficha">
        <FotoEquipo equipo={equipo} tamano={48} alto="100%" />
        <span className="eq-estado"><EstadoBadge estado={equipo.estado} /></span>
      </div>
      <div className="eq-cuerpo">
        <div className="eq-nombre" title={`${equipo.marca} ${equipo.modelo}`}>{equipo.marca} {equipo.modelo}</div>
        {equipo.numero_inventario && <span className="eq-inv fx-mono">{equipo.numero_inventario}</span>}
        <div className="eq-cat"><IconoCategoria nombre={equipo.categoria_nombre} /> {equipo.categoria_nombre}</div>
      </div>
      <div className="eq-pie">
        <div className="eq-quien">
          <span className={`eq-avatar${equipo.responsable ? '' : ' vacio'}`}>{equipo.responsable ? iniciales(equipo.responsable) : '–'}</span>
          <span className="nombre"><Responsable equipo={equipo} /></span>
        </div>
        <div className="eq-acciones">
          <button onClick={() => onVer(equipo)} title="Ver ficha" style={botonAccion('var(--info-bg-2)', 'var(--info-texto)')}><Eye size={16} /></button>
          <button data-solo-admin onClick={() => onEditar(equipo)} title="Editar" style={botonAccion('var(--edit-bg)', 'var(--edit-texto)')}><Pencil size={16} /></button>
          <button data-solo-admin onClick={() => onEliminar(equipo)} title="Eliminar" style={botonAccion('var(--peligro-bg)', 'var(--peligro-texto)')}><Trash2 size={16} /></button>
        </div>
      </div>
    </div>
  )
}

function Equipos() {
  const [equipos, setEquipos] = useState([])
  const [categorias, setCategorias] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)

  const [busqueda, setBusqueda] = useState('')
  // El filtro vive en la dirección (?estado=disponible): así el Dashboard puede enlazar directo a cada uno
  const [params, setParams] = useSearchParams()
  const estadoUrl = params.get('estado')
  const filtroActivo = filtros.some(f => f.key === estadoUrl) ? estadoUrl : 'todos'
  const setFiltroActivo = (key) => setParams(key === 'todos' ? {} : { estado: key }, { replace: true })
  const [vista, setVistaEstado] = useState(() => {
    try { return localStorage.getItem('fenrir.equipos.vista') === 'cuadricula' ? 'cuadricula' : 'lista' } catch { return 'lista' }
  })
  const setVista = (v) => {
    setVistaEstado(v)
    try { localStorage.setItem('fenrir.equipos.vista', v) } catch { /* sin almacenamiento: solo no se recuerda */ }
  }
  const [orden, setOrden] = useState({ campo: null, dir: 1 })

  const [modalAbierto, setModalAbierto] = useState(false)
  const [equipoEditando, setEquipoEditando] = useState(null)
  const [equipoAEliminar, setEquipoAEliminar] = useState(null)
  const [modalImportar, setModalImportar] = useState(false)
  const [fichaEquipo, setFichaEquipo] = useState(null)

  const cargarDatos = () => {
    setCargando(true)
    Promise.all([
      axios.get(`${API_URL}/equipos/`),
      axios.get(`${API_URL}/categorias-equipo/`),
    ])
      .then(([equiposRes, categoriasRes]) => {
        setEquipos(equiposRes.data)
        setCategorias(categoriasRes.data)
        setCargando(false)
      })
      .catch(err => {
        setError('No se pudo conectar con el servidor. ¿Está corriendo Django?')
        setCargando(false)
        console.error(err)
      })
  }

  useEffect(() => {
    cargarDatos()
  }, [])

  const conteos = useMemo(() => {
    const c = { todos: equipos.length, disponible: 0, asignado: 0, reparacion: 0, baja: 0 }
    equipos.forEach(e => { c[e.estado] = (c[e.estado] || 0) + 1 })
    return c
  }, [equipos])

  const equiposFiltrados = useMemo(() => {
    let lista = equipos.filter(e => {
      const coincideFiltro = filtroActivo === 'todos' || e.estado === filtroActivo
      const texto = busqueda.trim().toLowerCase()
      const coincideBusqueda = !texto || [e.marca, e.modelo, e.numero_serie, e.numero_inventario, e.imei, e.categoria_nombre, e.responsable]
        .some(campo => (campo || '').toLowerCase().includes(texto))
      return coincideFiltro && coincideBusqueda
    })

    if (orden.campo) {
      lista = [...lista].sort((a, b) => {
        const valA = (a[orden.campo] || '').toString().toLowerCase()
        const valB = (b[orden.campo] || '').toString().toLowerCase()
        if (valA < valB) return -1 * orden.dir
        if (valA > valB) return 1 * orden.dir
        return 0
      })
    }

    return lista
  }, [equipos, busqueda, filtroActivo, orden])

  const toggleOrden = (campo) => {
    setOrden(prev => prev.campo === campo ? { campo, dir: prev.dir * -1 } : { campo, dir: 1 })
  }

  const abrirNuevo = () => {
    setEquipoEditando(null)
    setModalAbierto(true)
  }

  const abrirEditar = (equipo) => {
    setEquipoEditando(equipo)
    setModalAbierto(true)
  }

  const cerrarModal = () => {
    setModalAbierto(false)
    setEquipoEditando(null)
  }

  const handleGuardar = async (form, extras = {}) => {
    let guardado
    try {
      const res = equipoEditando
        ? await axios.put(`${API_URL}/equipos/${equipoEditando.id}/`, { ...form })
        : await axios.post(`${API_URL}/equipos/`, { ...form })
      guardado = res.data
    } catch (err) {
      alert(mensajeServidor(err, 'Error al guardar. Revisa que todos los campos requeridos estén llenos.'))
      console.error(err.response?.data || err)
      return
    }
    // La foto va aparte (el equipo ya quedó guardado): si falla, se avisa sin perder lo demás.
    let avisoFoto = null
    try {
      if (extras.foto) {
        const datos = new FormData()
        datos.append('foto', extras.foto)
        await axios.post(`${API_URL}/equipos/${guardado.id}/foto/`, datos)
      } else if (extras.quitarFoto && equipoEditando) {
        await axios.delete(`${API_URL}/equipos/${guardado.id}/foto/`)
      }
    } catch (err) {
      avisoFoto = mensajeServidor(err, 'No se pudo guardar la foto.')
      console.error(err.response?.data || err)
    }
    cerrarModal()
    cargarDatos()
    if (avisoFoto) alert(`El equipo se guardó, pero la foto no: ${avisoFoto}`)
  }

  const confirmarEliminar = () => {
    if (!equipoAEliminar) return
    axios.delete(`${API_URL}/equipos/${equipoAEliminar.id}/`)
      .then(() => {
        setEquipoAEliminar(null)
        cargarDatos()
      })
      .catch(err => {
        alert(err.response?.status === 409 && err.response.data?.detail ? err.response.data.detail : 'No se pudo eliminar el equipo.')
        setEquipoAEliminar(null)
        console.error(err)
      })
  }

  if (cargando) return <p>Cargando equipos...</p>
  if (error) return <p style={{ color: 'var(--peligro-texto)' }}>{error}</p>

  const columnas = [
    { key: 'numero_inventario', label: 'Inventario' },
    { key: 'marca', label: 'Marca' },
    { key: 'modelo', label: 'Modelo' },
    { key: 'numero_serie', label: 'N° Serie' },
    { key: 'categoria_nombre', label: 'Categoría' },
    { key: 'estado', label: 'Estado' },
    { key: 'responsable', label: 'Responsable' },
  ]

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <h1 style={{ color: 'var(--acento-texto)', margin: 0 }}>Equipos</h1>
                    <button
            onClick={() => descargarArchivo(`${API_URL}/equipos/exportar/`, 'equipos.xlsx')}
            style={{
              display: 'flex', alignItems: 'center', gap: '0.4rem',
              background: 'var(--exp-bg)', border: '1px solid var(--exp-borde)', borderRadius: '6px',
              padding: '0.4rem 0.7rem', color: 'var(--exp-texto)', fontSize: '0.82rem',
            }}
          >
            <Download size={14} /> Exportar Excel
          </button>
          <button data-solo-admin
            onClick={() => setModalImportar(true)}
            style={{
              display: 'flex', alignItems: 'center', gap: '0.4rem',
              background: 'var(--exp-bg)', border: '1px solid var(--exp-borde)', borderRadius: '6px',
              padding: '0.4rem 0.7rem', color: 'var(--exp-texto)', fontSize: '0.82rem',
            }}
          >
            <Download size={14} style={{ transform: 'rotate(180deg)' }} /> Importar Excel
          </button>
        </div>
        <button data-solo-admin
          onClick={abrirNuevo}
          style={{
            display: 'flex', alignItems: 'center', gap: '0.5rem',
            backgroundColor: 'var(--accion)', color: 'var(--sobre-accion)', border: 'none',
            padding: '0.6rem 1.1rem', borderRadius: '8px', fontWeight: 'bold',
            fontSize: '0.95rem',
          }}
        >
          <Plus size={18} /> Nuevo equipo
        </button>
      </div>

      <div style={{ position: 'relative', marginBottom: '1rem' }}>
        <Search size={17} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--texto-4)' }} />
        <input
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar por marca, modelo, serie, inventario, IMEI, categoría o responsable..."
          style={{
            width: '100%', padding: '0.65rem 1rem 0.65rem 2.5rem', borderRadius: '10px',
            border: '1px solid var(--campo-borde)', backgroundColor: 'var(--campo-bg-2)',
            color: 'var(--texto-claro)', fontSize: '0.9rem', boxSizing: 'border-box',
          }}
        />
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        {filtros.map(f => (
          <button
            key={f.key}
            onClick={() => setFiltroActivo(f.key)}
            style={{
              padding: '0.4rem 0.9rem', borderRadius: '999px',
              border: filtroActivo === f.key ? '1px solid var(--acento)' : '1px solid var(--campo-borde)',
              backgroundColor: filtroActivo === f.key ? 'rgba(248,194,46,0.12)' : 'transparent',
              color: filtroActivo === f.key ? 'var(--acento-texto)' : 'var(--texto-tenue)',
              fontSize: '0.82rem', fontWeight: filtroActivo === f.key ? 600 : 500,
            }}
          >
            {f.label} ({f.key === 'todos' ? conteos.todos : (conteos[f.key] || 0)})
          </button>
        ))}
        <span style={{ marginLeft: 'auto', display: 'inline-flex', border: '1px solid var(--campo-borde)', borderRadius: '8px', overflow: 'hidden' }} role="group" aria-label="Tipo de vista">
          {[['lista', 'Lista', List], ['cuadricula', 'Cuadrícula', LayoutGrid]].map(([key, nombre, Icono]) => (
            <button
              key={key} onClick={() => setVista(key)} title={`Vista de ${nombre.toLowerCase()}`} aria-pressed={vista === key}
              style={{
                display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.4rem 0.75rem', border: 'none',
                backgroundColor: vista === key ? 'rgba(248,194,46,0.12)' : 'transparent',
                color: vista === key ? 'var(--acento-texto)' : 'var(--texto-tenue)', fontSize: '0.82rem', fontWeight: vista === key ? 600 : 500,
              }}
            >
              <Icono size={15} /> {nombre}
            </button>
          ))}
        </span>
      </div>

      {vista === 'cuadricula' ? (
        equiposFiltrados.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', color: 'var(--texto-4)', padding: '2rem' }}>No se encontraron equipos con esos criterios.</div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '1rem' }}>
            {equiposFiltrados.map(equipo => (
              <TarjetaEquipo key={equipo.id} equipo={equipo} onVer={setFichaEquipo} onEditar={abrirEditar} onEliminar={setEquipoAEliminar} />
            ))}
          </div>
        )
      ) : (
      <div className="card">
        <table>
          <thead>
            <tr>
              {columnas.map(col => (
                <th key={col.key} style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => toggleOrden(col.key)}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                    {col.label}
                    <ArrowUpDown size={12} style={{ opacity: orden.campo === col.key ? 1 : 0.35 }} />
                  </span>
                </th>
              ))}
              <th>Procesador</th>
              <th>RAM</th>
              <th style={{ textAlign: 'right' }}>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {equiposFiltrados.length === 0 ? (
              <tr>
                <td colSpan={10} style={{ textAlign: 'center', color: 'var(--texto-4)', padding: '2rem' }}>
                  No se encontraron equipos con esos criterios.
                </td>
              </tr>
            ) : (
              equiposFiltrados.map((equipo, i) => (
                <tr key={equipo.id} style={{ backgroundColor: i % 2 === 1 ? 'rgba(var(--velo-rgb), 0.015)' : 'transparent' }}>
                  <td className="fx-mono">{equipo.numero_inventario}</td>
                  <td>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.55rem' }}>
                      {equipo.foto_url && <FotoEquipo equipo={equipo} tamano={16} ancho="34px" alto="34px" />}
                      {equipo.marca}
                    </span>
                  </td>
                  <td>{equipo.modelo}</td>
                  <td className="fx-mono">
                    {equipo.numero_serie}
                    {equipo.imei && <div style={{ fontSize: '0.72rem', color: 'var(--texto-5)' }}>IMEI: {equipo.imei}</div>}
                  </td>
                  <td>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                      <IconoCategoria nombre={equipo.categoria_nombre} /> {equipo.categoria_nombre}
                    </span>
                  </td>
                  <td><EstadoBadge estado={equipo.estado} /></td>
                  <td><Responsable equipo={equipo} /></td>
                  <td>{equipo.procesador}</td>
                  <td>{equipo.memoria_ram}</td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                      <button
                        onClick={() => setFichaEquipo(equipo)}
                        title="Ver ficha"
                        style={{ background: 'var(--info-bg-2)', border: 'none', borderRadius: '6px', padding: '0.4rem', color: 'var(--info-texto)', display: 'flex' }}
                      >
                        <Eye size={16} />
                      </button>
                      <button data-solo-admin
                        onClick={() => abrirEditar(equipo)}
                        title="Editar"
                        style={{ background: 'var(--edit-bg)', border: 'none', borderRadius: '6px', padding: '0.4rem', color: 'var(--edit-texto)', display: 'flex' }}
                      >
                        <Pencil size={16} />
                      </button>
                      <button data-solo-admin
                        onClick={() => setEquipoAEliminar(equipo)}
                        title="Eliminar"
                        style={{ background: 'var(--peligro-bg)', border: 'none', borderRadius: '6px', padding: '0.4rem', color: 'var(--peligro-texto)', display: 'flex' }}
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
      )}

      <Modal
        isOpen={modalAbierto}
        onClose={cerrarModal}
        title={equipoEditando ? 'Editar equipo' : 'Nuevo equipo'}
      >
        <EquipoForm
          categorias={categorias}
          equipoInicial={equipoEditando}
          onSubmit={handleGuardar}
          onCancel={cerrarModal}
          onCategoriaCreada={cargarDatos}
        />
      </Modal>

      <Modal isOpen={!!fichaEquipo} onClose={() => setFichaEquipo(null)} title="Ficha del equipo">
        {fichaEquipo && (
          <FichaEquipo
            equipo={equipos.find(x => x.id === fichaEquipo.id) || fichaEquipo}
            onEditar={(eq) => { setFichaEquipo(null); abrirEditar(eq) }}
            onCerrar={() => setFichaEquipo(null)}
          />
        )}
      </Modal>

      <Modal isOpen={modalImportar} onClose={() => setModalImportar(false)} title="Importar equipos desde Excel">
        <ImportarExcelForm
          urlPlantilla={`${API_URL}/equipos/plantilla/`}
          urlImportar={`${API_URL}/equipos/importar/`}
          nombrePlantilla="plantilla_equipos.xlsx"
          onTerminado={() => { setModalImportar(false); cargarDatos() }}
          onCancel={() => setModalImportar(false)}
        />
      </Modal>

      <ConfirmDialog
        isOpen={!!equipoAEliminar}
        title="¿Eliminar este equipo?"
        message={equipoAEliminar ? `Se eliminará ${equipoAEliminar.marca} ${equipoAEliminar.modelo} (${equipoAEliminar.numero_serie}). También se borrará su historial de asignaciones y mantenimientos. Esta acción no se puede deshacer. Si solo dejó de usarse, mejor márcalo como «De baja».` : ''}
        onConfirm={confirmarEliminar}
        onCancel={() => setEquipoAEliminar(null)}
      />
    </div>
  )
}

export default Equipos
