import { useLocation } from 'react-router-dom'
import { Lock } from '../ui/icons'

const RUTAS = ['/equipos', '/mantenimientos', '/licencias', '/asignaciones']

// Aviso para quien no es administrador: puede consultar, pero no registrar ni modificar.
function ModoConsulta() {
  const { pathname } = useLocation()
  if (!RUTAS.some(r => pathname === r || pathname.startsWith(r + '/'))) return null
  return (
    <div className="modo-consulta-aviso" role="note">
      <Lock size={18} />
      <div>
        <b>Modo consulta.</b> Puedes ver toda la información, pero solo los administradores pueden registrar, cambiar o eliminar.
        Si necesitas un cambio, pídelo a un administrador.
      </div>
    </div>
  )
}

export default ModoConsulta
