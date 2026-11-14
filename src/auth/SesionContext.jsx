import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { tokenStore } from '../api/client'
import { authApi } from '../api/servicios'

const SesionContext = createContext(null)

const INACTIVIDAD_MS = 15 * 60 * 1000 // RNF de seguridad: 15 minutos
const AVISO_MS = 2 * 60 * 1000        // avisar 2 minutos antes
const AVISO_KEY = 'sdj.aviso'

export function guardarAviso(texto) {
  sessionStorage.setItem(AVISO_KEY, texto)
}
export function tomarAviso() {
  const t = sessionStorage.getItem(AVISO_KEY)
  sessionStorage.removeItem(AVISO_KEY)
  return t
}

export function SesionProvider({ children }) {
  const [usuario, setUsuario] = useState(null)
  const [cargando, setCargando] = useState(Boolean(tokenStore.get()))
  const [restante, setRestante] = useState(null) // ms antes del cierre, solo mientras se muestra el aviso
  const ultimaActividad = useRef(Date.now())
  const avisoVisible = useRef(false)

  const cerrarLocal = useCallback((aviso) => {
    tokenStore.clear()
    setUsuario(null)
    setRestante(null)
    avisoVisible.current = false
    if (aviso) guardarAviso(aviso)
  }, [])

  const cerrarSesion = useCallback(async (aviso) => {
    try { if (tokenStore.get()) await authApi.logout() } catch { /* el token ya no era válido */ }
    cerrarLocal(aviso)
  }, [cerrarLocal])

  // Restaurar sesión al recargar la página
  useEffect(() => {
    if (!tokenStore.get()) return
    authApi.sesion()
      .then(setUsuario)
      .catch(() => cerrarLocal())
      .finally(() => setCargando(false))
  }, [cerrarLocal])

  // El backend respondió 401: token vencido, revocado o sesión mayor a 8 h
  useEffect(() => {
    const h = () => cerrarLocal('Tu sesión ha expirado. Ingresa nuevamente con CUBICOL.')
    window.addEventListener('sdj:sesion-expirada', h)
    return () => window.removeEventListener('sdj:sesion-expirada', h)
  }, [cerrarLocal])

  // Cierre por inactividad
  useEffect(() => {
    if (!usuario) return
    // Mientras el aviso está abierto, solo el botón "Seguir conectado" reinicia el contador
    const marcar = () => {
      if (!avisoVisible.current) ultimaActividad.current = Date.now()
    }
    const eventos = ['pointerdown', 'keydown', 'scroll', 'touchstart']
    eventos.forEach((e) => window.addEventListener(e, marcar, { passive: true }))
    const intervalo = setInterval(() => {
      const quedan = INACTIVIDAD_MS - (Date.now() - ultimaActividad.current)
      if (quedan <= 0) {
        clearInterval(intervalo)
        cerrarSesion('Cerramos tu sesión por 15 minutos de inactividad, para proteger tus datos.')
      } else if (quedan <= AVISO_MS) {
        avisoVisible.current = true
        setRestante(quedan)
      }
    }, 1000)
    return () => {
      eventos.forEach((e) => window.removeEventListener(e, marcar))
      clearInterval(intervalo)
    }
  }, [usuario, cerrarSesion])

  const seguirConectado = useCallback(async () => {
    ultimaActividad.current = Date.now()
    avisoVisible.current = false
    setRestante(null)
    try { setUsuario(await authApi.sesion()) } catch { /* el 401 ya se maneja arriba */ }
  }, [])

  const iniciarSesion = useCallback(async (code, state) => {
    const t = await authApi.callback(code, state)
    tokenStore.set(t.token)
    ultimaActividad.current = Date.now()
    setUsuario(t.usuario)
    return t.usuario
  }, [])

  const puede = useCallback((...permisos) => Boolean(usuario?.permisos?.some((p) => permisos.includes(p))), [usuario])

  const valor = {
    usuario,
    cargando,
    esApoderado: usuario?.rol === 'APODERADO',
    puede,
    iniciarSesion,
    cerrarSesion,
    restante,
    seguirConectado,
  }
  return <SesionContext.Provider value={valor}>{children}</SesionContext.Provider>
}

export const useSesion = () => useContext(SesionContext)
