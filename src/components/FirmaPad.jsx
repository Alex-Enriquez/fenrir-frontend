import { useEffect, useRef, useState } from 'react'

const ANCHO = 600
const ALTO = 220

// Lienzo para firmar con mouse, dedo o stylus. Entrega la firma como PNG (data URL) en onChange; null si está vacío.
function FirmaPad({ onChange, deshabilitado = false }) {
  const canvas = useRef(null)
  const dibujando = useRef(false)
  const ultimo = useRef(null)
  const [conTrazo, setConTrazo] = useState(false)

  const limpiar = () => {
    const c = canvas.current
    const ctx = c.getContext('2d')
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, ANCHO, ALTO)
    ctx.strokeStyle = '#D5DBE8'
    ctx.lineWidth = 1
    ctx.setLineDash([6, 6])
    ctx.beginPath(); ctx.moveTo(30, ALTO - 50); ctx.lineTo(ANCHO - 30, ALTO - 50); ctx.stroke()   // línea guía
    ctx.setLineDash([])
  }

  useEffect(() => { limpiar() }, [])

  const punto = (e) => {
    const r = canvas.current.getBoundingClientRect()
    return { x: ((e.clientX - r.left) * ANCHO) / r.width, y: ((e.clientY - r.top) * ALTO) / r.height, p: e.pressure > 0 ? e.pressure : 0.5 }
  }

  const empezar = (e) => {
    if (deshabilitado) return
    e.preventDefault()
    canvas.current.setPointerCapture(e.pointerId)
    dibujando.current = true
    ultimo.current = punto(e)
    // un toque sin movimiento deja un punto
    const ctx = canvas.current.getContext('2d')
    ctx.fillStyle = '#0B1B4D'
    ctx.beginPath(); ctx.arc(ultimo.current.x, ultimo.current.y, 1.8, 0, Math.PI * 2); ctx.fill()
  }

  const mover = (e) => {
    if (!dibujando.current) return
    e.preventDefault()
    const ctx = canvas.current.getContext('2d')
    const eventos = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]
    ctx.strokeStyle = '#0B1B4D'
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    for (const ev of eventos.length ? eventos : [e]) {
      const p = punto(ev)
      ctx.lineWidth = 2 + p.p * 2.5
      ctx.beginPath(); ctx.moveTo(ultimo.current.x, ultimo.current.y); ctx.lineTo(p.x, p.y); ctx.stroke()
      ultimo.current = p
    }
  }

  const terminar = (e) => {
    if (!dibujando.current) return
    e.preventDefault()
    dibujando.current = false
    setConTrazo(true)
    onChange(canvas.current.toDataURL('image/png'))
  }

  const borrar = () => { limpiar(); setConTrazo(false); onChange(null) }

  return (
    <div>
      <canvas
        ref={canvas} width={ANCHO} height={ALTO} aria-label="Área para firmar"
        onPointerDown={empezar} onPointerMove={mover} onPointerUp={terminar} onPointerCancel={terminar} onPointerLeave={terminar}
        style={{
          width: '100%', aspectRatio: `${ANCHO} / ${ALTO}`, touchAction: 'none', cursor: deshabilitado ? 'not-allowed' : 'crosshair',
          borderRadius: 10, border: '1px solid var(--campo-borde)', background: '#FFFFFF', display: 'block', opacity: deshabilitado ? 0.6 : 1,
        }}
      />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.4rem', fontSize: '0.78rem', color: 'var(--texto-4)' }}>
        <span>{conTrazo ? 'Firma lista para guardar.' : 'Firma con el dedo, el stylus o el mouse.'}</span>
        <button type="button" onClick={borrar} disabled={!conTrazo || deshabilitado} style={{ background: 'none', border: 'none', color: 'var(--acento-texto)', textDecoration: 'underline', cursor: 'pointer', opacity: conTrazo ? 1 : 0.4 }}>
          Borrar y empezar de nuevo
        </button>
      </div>
    </div>
  )
}

export default FirmaPad
