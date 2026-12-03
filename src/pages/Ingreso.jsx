import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'
import { authApi } from '../api/servicios'
import { useSesion, tomarAviso } from '../auth/SesionContext'
import { Aviso, Boton, Campo, Cargando, ErrorApi, Selector } from '../components/ui'

// Selector de usuarios del CUBICOL simulado: visible con `npm run dev` salvo VITE_DEMO_LOGIN=false;
// en un build de producción solo aparece si VITE_DEMO_LOGIN=true.
const DEMO = import.meta.env.VITE_DEMO_LOGIN
  ? import.meta.env.VITE_DEMO_LOGIN === 'true'
  : import.meta.env.DEV
const STATE_KEY = 'sdj.sso-state'

const USUARIOS_PRUEBA = [
  { code: 'apoderado1', texto: 'Lucía Mendoza — apoderada' },
  { code: 'apoderado2', texto: 'Carlos Quispe — apoderado' },
  { code: 'apoderado3', texto: 'Rosa Flores — apoderada' },
  { code: 'apoderado4', texto: 'Pedro Salas — apoderado' },
  { code: 'subdirector', texto: 'Ana Torres — Subdirección' },
  { code: 'secretaria', texto: 'María Campos — Secretaría académica' },
  { code: 'tesoreria', texto: 'Jorge Ramos — Tesorería' },
]

function MarcoIngreso({ children }) {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="aparecer w-full max-w-[27rem] rounded-2xl border border-linea bg-white px-7 py-9 text-center sm:px-10">
        <img src="/escudo.png" alt="Escudo del Colegio Santo Domingo" className="mx-auto h-20 w-auto" />
        {children}
      </div>
    </main>
  )
}

/** CU-1: Iniciar sesión mediante el SSO de CUBICOL. */
export function Ingreso() {
  const { usuario } = useSesion()
  const navigate = useNavigate()
  const [aviso] = useState(() => tomarAviso())
  const [hint, setHint] = useState(USUARIOS_PRUEBA[0].code)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState(null)

  if (usuario) return <Navigate to="/" replace />

  async function continuar() {
    setCargando(true)
    setError(null)
    try {
      const { urlAutorizacion, state } = await authApi.inicio(DEMO ? hint : undefined)
      sessionStorage.setItem(STATE_KEY, state)
      if (/^https?:\/\//i.test(urlAutorizacion)) {
        // CUBICOL real: redirige al proveedor de identidad, que vuelve a /auth/callback
        window.location.assign(urlAutorizacion)
      } else {
        // CUBICOL simulado: entrega directamente el code y el state
        const q = new URL(urlAutorizacion, window.location.origin).searchParams
        navigate(`/auth/callback?code=${encodeURIComponent(q.get('code'))}&state=${encodeURIComponent(q.get('state') || state)}`)
      }
    } catch (e) {
      setError(e)
      setCargando(false)
    }
  }

  return (
    <MarcoIngreso>
      <h1 className="mt-6 font-display text-[2.3rem] leading-tight">Tu próximo capítulo</h1>
      <p className="mx-auto mt-3 max-w-xs text-tenue">
        Ingresa al portal de matrícula del Colegio Santo Domingo de Jicamarca con tu cuenta de CUBICOL.
      </p>

      <div className="mt-7 space-y-4 text-left">
        {aviso && <Aviso tipo="info">{aviso}</Aviso>}
        <ErrorApi error={error} />
        {DEMO && (
          <Campo etiqueta="Usuario de prueba" ayuda="Solo en desarrollo: CUBICOL está simulado por el backend.">
            {(p) => (
              <Selector {...p} value={hint} onChange={(e) => setHint(e.target.value)}>
                {USUARIOS_PRUEBA.map((u) => <option key={u.code} value={u.code}>{u.texto}</option>)}
              </Selector>
            )}
          </Campo>
        )}
        <Boton className="w-full" onClick={continuar} cargando={cargando}>
          Continuar con CUBICOL
        </Boton>
      </div>

      <p className="mt-6 flex items-center justify-center gap-1.5 text-[0.9rem] text-sutil">
        <ShieldCheck className="size-4" aria-hidden />
        No guardamos tu contraseña: la valida CUBICOL.
      </p>
    </MarcoIngreso>
  )
}

/** Vuelta desde CUBICOL con ?code=…&state=… */
export function RetornoSso() {
  const [params] = useSearchParams()
  const { iniciarSesion } = useSesion()
  const navigate = useNavigate()
  const [error, setError] = useState(null)
  const usado = useRef(false) // el code de CUBICOL es de un solo uso

  useEffect(() => {
    if (usado.current) return
    usado.current = true
    const code = params.get('code')
    const state = params.get('state')
    const esperado = sessionStorage.getItem(STATE_KEY)
    sessionStorage.removeItem(STATE_KEY)
    if (!code || (esperado && state !== esperado)) {
      setError(new Error('No pudimos validar el regreso desde CUBICOL. Vuelve a intentarlo desde el inicio.'))
      return
    }
    iniciarSesion(code, state)
      .then(() => navigate('/', { replace: true }))
      .catch(setError)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <MarcoIngreso>
      {error ? (
        <div className="mt-6 space-y-5 text-left">
          <ErrorApi error={error} />
          <Boton variante="secundario" className="w-full" onClick={() => navigate('/ingreso', { replace: true })}>
            Volver al inicio de sesión
          </Boton>
        </div>
      ) : (
        <Cargando texto="Validando tu identidad con CUBICOL…" className="justify-center" />
      )}
    </MarcoIngreso>
  )
}
