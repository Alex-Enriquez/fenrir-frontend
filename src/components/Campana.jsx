import { useCallback, useEffect, useRef, useState } from 'react'
import axios from 'axios'
import { API_URL } from '../config'
import { useEsAdmin } from '../context/perfil'
import { Bell, Check, X } from '../ui/icons'
import { mensajeServidor } from '../ui/mensajes'
import Toast from './Toast'

const CADA_MS = 30000          // se revisa cada 30 segundos (sin conexiones permanentes)
const CLAVE_AVISO = 'fenrir.aviso_solicitudes'

function cuando(fecha) {
  if (!fecha) return ''
  const min = Math.round((Date.now() - new Date(fecha).getTime()) / 60000)
  if (min < 1) return 'hace un momento'
  if (min < 60) return `hace ${min} min`
  const h = Math.round(min / 60)
  if (h < 24) return `hace ${h} h`
  return new Date(fecha).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' })
}

// Campana de la barra superior. Solo la ven los administradores.
function Campana() {
  const esAdmin = useEsAdmin()
  const [datos, setDatos] = useState({ total: 0, solicitudes_pendientes: [], solicitudes_recientes: [] })
  const [abierta, setAbierta] = useState(false)
  const [ocupada, setOcupada] = useState(null)       // id de la solicitud que se está resolviendo
  const [confirmando, setConfirmando] = useState(null) // id cuyo rechazo espera confirmación
  const [toast, setToast] = useState(null)
  const raiz = useRef(null)
  const avisado = useRef(false)

  const cargar = useCallback(() => {
    return axios.get(`${API_URL}/notificaciones/`)
      .then(res => {
        setDatos(res.data)
        // Aviso discreto, una sola vez por sesión del navegador, si al entrar hay algo pendiente
        if (!avisado.current) {
          avisado.current = true
          let yaAvisado = false
          try { yaAvisado = sessionStorage.getItem(CLAVE_AVISO) === '1' } catch { /* sin almacenamiento */ }
          if (res.data.total > 0 && !yaAvisado) {
            try { sessionStorage.setItem(CLAVE_AVISO, '1') } catch { /* sin almacenamiento */ }
            setToast({ mensaje: `Hay ${res.data.total} ${res.data.total === 1 ? 'solicitud de acceso' : 'solicitudes de acceso'} por revisar.`, tipo: 'exito' })
          }
        }
      })
      .catch(() => { /* sin conexión por un momento: se conserva lo último y se reintenta */ })
  }, [])

  useEffect(() => {
    if (esAdmin !== true) return undefined
    cargar()
    const cadaVez = () => { if (!document.hidden) cargar() }
    const t = setInterval(cadaVez, CADA_MS)
    document.addEventListener('visibilitychange', cadaVez)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', cadaVez) }
  }, [esAdmin, cargar])

  useEffect(() => {
    if (!abierta) return undefined
    const fuera = (e) => { if (raiz.current && !raiz.current.contains(e.target)) setAbierta(false) }
    const tecla = (e) => { if (e.key === 'Escape') setAbierta(false) }
    document.addEventListener('mousedown', fuera)
    document.addEventListener('keydown', tecla)
    return () => { document.removeEventListener('mousedown', fuera); document.removeEventListener('keydown', tecla) }
  }, [abierta])

  if (esAdmin !== true) return null

  const resolver = (s, accion) => {
    setOcupada(s.id)
    axios.post(`${API_URL}/solicitudes-acceso/${s.id}/${accion}/`)
      .then(() => setToast({ mensaje: accion === 'aprobar' ? `Se aprobó el acceso de ${s.nombre_completo || s.correo}.` : `Se rechazó la solicitud de ${s.nombre_completo || s.correo}.`, tipo: 'exito' }))
      .catch(err => setToast({ mensaje: mensajeServidor(err, 'No se pudo completar la acción.'), tipo: 'error' }))
      .finally(() => { setOcupada(null); setConfirmando(null); cargar() })
  }

  const pendientes = datos.solicitudes_pendientes
  const recientes = datos.solicitudes_recientes

  return (
    <div className="campana" ref={raiz}>
      <button
        type="button" className="campana-btn" onClick={() => { setAbierta(a => !a); setConfirmando(null) }}
        aria-label={datos.total > 0 ? `Notificaciones: ${datos.total} por revisar` : 'Notificaciones'} aria-expanded={abierta} title="Notificaciones"
      >
        <Bell size={18} />
        {datos.total > 0 && <span className="campana-n">{datos.total > 9 ? '9+' : datos.total}</span>}
      </button>

      {abierta && (
        <div className="campana-panel" role="dialog" aria-label="Notificaciones">
          <div className="campana-tit">Solicitudes de acceso</div>
          {pendientes.length === 0 ? (
            <div className="campana-vacio">No hay solicitudes por revisar.</div>
          ) : pendientes.map(s => (
            <div key={s.id} className="campana-item">
              <div className="campana-quien">
                <b>{s.nombre_completo || s.correo}</b>
                <span>{s.correo} · {cuando(s.fecha_solicitud)}</span>
              </div>
              <div className="campana-acciones">
                {confirmando === s.id ? (
                  <>
                    <span className="campana-aviso">¿Rechazar? Se elimina la cuenta.</span>
                    <button type="button" className="campana-no" disabled={ocupada === s.id} onClick={() => resolver(s, 'rechazar')}>Sí, rechazar</button>
                    <button type="button" className="campana-sec" onClick={() => setConfirmando(null)}>Cancelar</button>
                  </>
                ) : (
                  <>
                    <button type="button" className="campana-si" disabled={ocupada === s.id} onClick={() => resolver(s, 'aprobar')}><Check size={14} /> Aprobar</button>
                    <button type="button" className="campana-sec" disabled={ocupada === s.id} onClick={() => setConfirmando(s.id)}><X size={14} /> Rechazar</button>
                  </>
                )}
              </div>
            </div>
          ))}

          {recientes.length > 0 && (
            <>
              <div className="campana-tit campana-tit2">Resueltas recientemente</div>
              {recientes.map(s => (
                <div key={s.id} className="campana-rec">
                  <span className={`campana-pill ${s.estado}`}>{s.estado === 'aprobada' ? 'Aprobada' : 'Rechazada'}</span>
                  <span className="campana-rec-txt"><b>{s.nombre_completo || s.correo}</b>{s.resuelta_por ? ` · por ${s.resuelta_por}` : ''} · {cuando(s.fecha_resolucion)}</span>
                </div>
              ))}
            </>
          )}
        </div>
      )}
      <Toast key={toast?.mensaje} mensaje={toast?.mensaje} tipo={toast?.tipo} onClose={() => setToast(null)} />
    </div>
  )
}

export default Campana
