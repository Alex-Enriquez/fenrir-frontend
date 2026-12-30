import { useState } from 'react'
import axios from 'axios'
import { API_URL } from '../config'
import { Check } from '../ui/icons'
import { mensajeServidor } from '../ui/mensajes'
import FirmaPad from './FirmaPad'

const ROLES = [
  { rol: 'entrega', titulo: 'Quien entrega', nombre: (r) => r.quien_entrega },
  { rol: 'recibe', titulo: 'Quien recibe', nombre: (r) => r.empleado_nombre },
]

const fechaHora = (f) => new Date(f).toLocaleString('es-MX', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })

function BloqueFirma({ rol, responsiva, onActualizada, onAviso }) {
  const vigente = responsiva.firmas.find(f => f.rol === rol.rol && !f.anulada)
  const [imagen, setImagen] = useState(null)
  const [confirmado, setConfirmado] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [version, setVersion] = useState(0)     // cambia para reiniciar el lienzo tras guardar

  const guardar = () => {
    setGuardando(true)
    axios.post(`${API_URL}/responsivas/${responsiva.id}/firmar/`, { rol: rol.rol, imagen, confirmado: true })
      .then(res => { onActualizada(res.data); onAviso(`Firma de ${rol.nombre(responsiva)} guardada.`, 'exito'); setImagen(null); setConfirmado(false); setVersion(v => v + 1) })
      .catch(err => onAviso(mensajeServidor(err, 'No se pudo guardar la firma.'), 'error'))
      .finally(() => setGuardando(false))
  }

  return (
    <div style={{ border: '1px solid var(--fx-line)', borderRadius: 12, padding: '0.9rem 1rem', marginBottom: '1rem' }}>
      <div style={{ fontWeight: 700, color: 'var(--texto-fuerte)' }}>{rol.titulo}: <span style={{ fontWeight: 500 }}>{rol.nombre(responsiva)}</span></div>
      {vigente ? (
        <div style={{ marginTop: '0.4rem', display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--exito-texto)', fontSize: '0.88rem' }}>
          <Check size={16} /> Firmada el {fechaHora(vigente.fecha_hora)} (capturó {vigente.capturada_por_nombre || 'un administrador'}).
        </div>
      ) : (
        <div style={{ marginTop: '0.6rem' }}>
          <FirmaPad key={version} onChange={setImagen} deshabilitado={guardando} />
          <label style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start', margin: '0.7rem 0', fontSize: '0.85rem', color: 'var(--texto-suave)' }}>
            <input type="checkbox" checked={confirmado} onChange={e => setConfirmado(e.target.checked)} style={{ marginTop: 3 }} />
            <span>Confirmo que {rol.nombre(responsiva)} leyó esta responsiva y firma de conformidad.</span>
          </label>
          <button
            type="button" disabled={!imagen || !confirmado || guardando} onClick={guardar}
            style={{ backgroundColor: 'var(--accion)', color: 'var(--sobre-accion)', border: 'none', padding: '0.55rem 1.1rem', borderRadius: 8, fontWeight: 700, opacity: !imagen || !confirmado || guardando ? 0.5 : 1 }}
          >
            {guardando ? 'Guardando...' : 'Guardar firma'}
          </button>
        </div>
      )}
    </div>
  )
}

function FirmarResponsiva({ responsiva, esAdmin, onActualizada, onAviso, onCerrar }) {
  const [anulando, setAnulando] = useState(false)
  const [motivo, setMotivo] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const anuladas = responsiva.firmas.filter(f => f.anulada)

  const anular = () => {
    setOcupado(true)
    axios.post(`${API_URL}/responsivas/${responsiva.id}/anular-firmas/`, { motivo })
      .then(res => { onActualizada(res.data); onAviso('Las firmas se anularon y quedó constancia.', 'exito'); setAnulando(false); setMotivo('') })
      .catch(err => onAviso(mensajeServidor(err, 'No se pudieron anular las firmas.'), 'error'))
      .finally(() => setOcupado(false))
  }

  return (
    <div>
      <div style={{ fontSize: '0.82rem', color: 'var(--texto-4)', marginBottom: '1rem' }}>
        Folio <b className="fx-mono">{responsiva.folio}</b>. Una vez firmada, la responsiva ya no se puede modificar ni eliminar.
        La firma dibujada es una constancia de conformidad capturada en este sistema; no equivale por sí sola a una firma electrónica avanzada o certificada.
      </div>

      {ROLES.map(rol => (
        <BloqueFirma key={rol.rol} rol={rol} responsiva={responsiva} onActualizada={onActualizada} onAviso={onAviso} />
      ))}

      {responsiva.bloqueada && esAdmin && (
        <div style={{ borderTop: '1px solid var(--fx-line)', paddingTop: '0.9rem' }}>
          {!anulando ? (
            <button type="button" onClick={() => setAnulando(true)} style={{ background: 'none', border: 'none', color: 'var(--peligro-texto)', textDecoration: 'underline', cursor: 'pointer' }}>
              Necesito corregir esta responsiva (anular firmas)
            </button>
          ) : (
            <div>
              <label style={{ display: 'block', marginBottom: '0.35rem', fontSize: '0.85rem' }}>Motivo (queda registrado junto con tu nombre y la fecha)</label>
              <textarea value={motivo} onChange={e => setMotivo(e.target.value)} rows={2} style={{ width: '100%', boxSizing: 'border-box', padding: '0.6rem 0.8rem', borderRadius: 8, border: '1px solid var(--campo-borde)', background: 'var(--campo-bg)', color: 'var(--texto-claro)' }} />
              <div style={{ display: 'flex', gap: '0.6rem', marginTop: '0.6rem' }}>
                <button type="button" disabled={motivo.trim().length < 10 || ocupado} onClick={anular} style={{ background: 'var(--fx-bad)', color: '#2A0710', border: 'none', borderRadius: 8, padding: '0.5rem 1rem', fontWeight: 700, opacity: motivo.trim().length < 10 || ocupado ? 0.5 : 1 }}>
                  Anular las firmas
                </button>
                <button type="button" onClick={() => { setAnulando(false); setMotivo('') }} style={{ background: 'transparent', border: '1px solid var(--fx-line-2)', color: 'var(--texto-2)', borderRadius: 8, padding: '0.5rem 1rem' }}>Cancelar</button>
              </div>
            </div>
          )}
        </div>
      )}

      {anuladas.length > 0 && (
        <div style={{ marginTop: '1rem', fontSize: '0.78rem', color: 'var(--texto-4)' }}>
          <b>Historial de firmas anuladas</b>
          {anuladas.map(f => (
            <div key={f.id}>· {f.nombre_firmante} ({f.rol === 'entrega' ? 'entrega' : 'recibe'}), firmada el {fechaHora(f.fecha_hora)} — anulada por {f.anulada_por_nombre} el {fechaHora(f.anulada_fecha)}: «{f.anulada_motivo}»</div>
          ))}
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem' }}>
        <button type="button" onClick={onCerrar} style={{ background: 'var(--cancel-bg)', color: 'var(--cancel-texto)', border: '1px solid var(--cancel-borde)', padding: '0.55rem 1.25rem', borderRadius: 8 }}>Cerrar</button>
      </div>
    </div>
  )
}

export default FirmarResponsiva
