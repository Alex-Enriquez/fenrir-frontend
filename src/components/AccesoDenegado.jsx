import { Link } from 'react-router-dom'
import { Lock, Eye, LayoutDashboard } from '../ui/icons'

// Pantalla para quien entra a una sección reservada a administradores.
function AccesoDenegado({ mensaje }) {
  return (
    <div className="acceso-tarjeta">
      <div className="acceso-candado"><Lock size={34} weight="duotone" /></div>
      <h2 className="acceso-titulo">Esta sección es solo para administradores</h2>
      <p className="acceso-texto">
        {mensaje || 'Tu cuenta puede consultar el inventario, pero esta parte contiene información o acciones reservadas.'}
      </p>
      <ul className="acceso-lista">
        <li>Consultar equipos, licencias, asignaciones y mantenimientos</li>
        <li>Ver la ficha e historial de cada equipo</li>
        <li>Editar tu perfil y cambiar tu contraseña</li>
      </ul>
      <div className="acceso-acciones">
        <Link to="/" className="acceso-btn primario"><LayoutDashboard size={16} /> Ir al inicio</Link>
        <Link to="/equipos" className="acceso-btn"><Eye size={16} /> Ver equipos</Link>
      </div>
      <p className="acceso-nota">¿Necesitas acceso? Pídelo a un administrador del sistema.</p>
    </div>
  )
}

export default AccesoDenegado
