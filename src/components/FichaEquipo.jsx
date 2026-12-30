import { useEffect, useState } from 'react'
import axios from 'axios'
import { API_URL } from '../config'
import { ESTADO_NOMBRE } from '../ui/estados'
import { urlFoto } from '../utils/urlFoto'

const fecha = (f) => (f ? new Date(`${String(f).slice(0, 10)}T00:00:00`).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' }) : '')
const dinero = (v) => (v ? Number(v).toLocaleString('es-MX', { style: 'currency', currency: 'MXN' }) : '')

const TIPOS = {
  alta: { color: 'var(--fx-info)', nombre: 'Alta' },
  asignacion: { color: 'var(--fx-ok)', nombre: 'Asignación' },
  devolucion: { color: 'var(--fx-faint)', nombre: 'Devolución' },
  mantenimiento: { color: 'var(--fx-warn)', nombre: 'Mantenimiento' },
  responsiva: { color: 'var(--fx-violet)', nombre: 'Responsiva' },
}

// Ficha de un equipo: datos principales y su historial (altas, asignaciones, mantenimientos, responsivas)
function FichaEquipo({ equipo, onEditar, onCerrar }) {
  const [eventos, setEventos] = useState(null)
  const [error, setError] = useState('')
  const [fotoRota, setFotoRota] = useState(false)

  useEffect(() => {
    let vivo = true
    axios.get(`${API_URL}/equipos/${equipo.id}/historial/`)
      .then(res => { if (vivo) setEventos(res.data.eventos) })
      .catch(() => { if (vivo) setError('No se pudo cargar el historial.') })
    return () => { vivo = false }
  }, [equipo.id])

  const filas = [
    ['Número de inventario', equipo.numero_inventario],
    ['Número de serie', equipo.numero_serie],
    ['Categoría', equipo.categoria_nombre],
    ['Estado', ESTADO_NOMBRE[equipo.estado] || equipo.estado],
    ['Responsable', equipo.responsable || (equipo.estado === 'baja' ? '' : 'Sin responsable')],
    ['Ubicación', equipo.ubicacion],
    ['Procesador', equipo.procesador],
    ['Memoria RAM', equipo.memoria_ram],
    ['Disco', [equipo.disco_tipo, equipo.disco_capacidad].filter(Boolean).join(' ')],
    ['Sistema operativo', equipo.sistema_operativo],
    ['IMEI', equipo.imei],
    ['Línea telefónica', equipo.linea_telefonica ? [equipo.linea_telefonica.numero, equipo.linea_telefonica.operador].filter(Boolean).join(' · ') : ''],
    ['Fecha de compra', fecha(equipo.fecha_compra)],
    ['Proveedor', equipo.proveedor],
    ['Garantía hasta', fecha(equipo.garantia_hasta)],
    ['Costo', dinero(equipo.costo)],
  ].filter(([, v]) => v)

  const foto = equipo.foto_url && !fotoRota ? urlFoto(equipo.foto_url) : ''

  return (
    <div>
      <div className="ficha-cab">
        <div className="ficha-foto">
          {foto
            ? <img src={foto} alt={`${equipo.marca} ${equipo.modelo}`} onError={() => setFotoRota(true)} />
            : <span>Sin foto</span>}
        </div>
        <div>
          <div className="ficha-nombre">{equipo.marca} {equipo.modelo}</div>
          <div className="ficha-sub">{equipo.categoria_nombre}</div>
        </div>
      </div>

      <dl className="ficha-datos">
        {filas.map(([k, v]) => (
          <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
        ))}
      </dl>
      {equipo.observaciones && <p className="ficha-obs">{equipo.observaciones}</p>}

      <div className="form-section-title">Historial</div>
      {error && <p style={{ color: 'var(--peligro-texto)' }}>{error}</p>}
      {!error && eventos === null && <p style={{ color: 'var(--texto-4)' }}>Cargando historial...</p>}
      {eventos && (
        <ol className="ficha-linea">
          {eventos.map((e, i) => (
            <li key={i} style={{ '--c': (TIPOS[e.tipo] || TIPOS.alta).color }}>
              <span className="ficha-fecha">{fecha(e.fecha)}</span>
              <div>
                <b>{e.titulo}</b>
                {e.detalle && <div className="ficha-det">{e.detalle}</div>}
                {e.solucion && <div className="ficha-det">Solución: {e.solucion}</div>}
                {(e.realizado_por || e.costo) && (
                  <div className="ficha-det">{[e.realizado_por && `Por ${e.realizado_por}`, e.costo && dinero(e.costo)].filter(Boolean).join(' · ')}</div>
                )}
                {e.autorizado_por && <div className="ficha-det">Autorizó: {e.autorizado_por}</div>}
              </div>
            </li>
          ))}
        </ol>
      )}

      <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.2rem' }}>
        <button data-solo-admin type="button" onClick={() => onEditar(equipo)} style={{ flex: 1, backgroundColor: 'var(--accion)', color: 'var(--sobre-accion)', border: 'none', padding: '0.65rem 1.25rem', borderRadius: 6, fontWeight: 'bold' }}>Editar equipo</button>
        <button type="button" onClick={onCerrar} style={{ flex: 1, backgroundColor: 'var(--cancel-bg)', color: 'var(--cancel-texto)', border: '1px solid var(--cancel-borde)', padding: '0.65rem 1.25rem', borderRadius: 6 }}>Cerrar</button>
      </div>
    </div>
  )
}

export default FichaEquipo
