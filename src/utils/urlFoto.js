import { API_URL } from '../config'

// El servidor entrega la foto como ruta relativa (/media/...). Se completa con el mismo sitio que usa la API,
// así funciona igual en desarrollo (otro puerto), en la red local y detrás de un túnel.
export function urlFoto(ruta) {
  if (!ruta) return ''
  if (/^https?:/i.test(ruta)) return ruta
  try {
    return new URL(API_URL, window.location.href).origin + ruta
  } catch {
    return ruta
  }
}
