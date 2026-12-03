import { useCallback, useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { Bell, Clock, LifeBuoy, LogOut, Menu, MessageCircle, Phone, ShieldCheck, X } from 'lucide-react'
import { useSesion } from '../auth/SesionContext'
import { notificacionesApi } from '../api/servicios'
import { Boton, Cargando, ErrorApi, Modal, Vacio, cx } from '../components/ui'
import { fechaHora, iniciales } from '../lib/formato'
import { menuPara } from '../lib/accesos'

const ROL = { APODERADO: 'Apoderado', SUBDIRECTOR: 'Subdirección', SECRETARIA: 'Secretaría académica', TESORERIA: 'Tesorería' }

function Marca() {
  return (
    <div className="flex items-center gap-3 px-1">
      <img src="/escudo.png" alt="" className="h-11 w-auto" />
      <div className="leading-tight">
        <p className="font-display text-[1.35rem] text-bosque-900">Santo Domingo</p>
        <p className="text-[0.8rem] text-sutil">Colegio · Jicamarca</p>
      </div>
    </div>
  )
}

function Navegacion({ items, alNavegar }) {
  return (
    <nav aria-label="Menú principal">
      <ul className="space-y-1">
        {items.map(({ a, texto, icono: Icono, fin }) => (
          <li key={a}>
            <NavLink
              to={a}
              end={fin}
              onClick={alNavegar}
              className={({ isActive }) => cx(
                'flex min-h-12 items-center gap-3 rounded-lg px-3 font-medium transition-colors',
                isActive ? 'bg-bosque-100 text-bosque-900' : 'text-tenue hover:bg-bosque-50 hover:text-tinta',
              )}
            >
              <Icono className="size-5" aria-hidden />
              {texto}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

function Lateral({ items, alNavegar, sesion, alAyuda }) {
  return (
    <div className="flex h-full flex-col gap-6 px-4 py-5">
      <Marca />
      <div className="rounded-lg border border-linea bg-fondo px-3 py-2.5 text-[0.92rem]">
        <span className="text-sutil">Sede</span> <span className="font-semibold">Jicamarca</span>
      </div>
      <div>
        <p className="mb-2 px-3 text-[0.85rem] font-medium text-sutil">
          {sesion.esApoderado ? 'Portal del apoderado' : ROL[sesion.usuario.rol] || 'Personal'}
        </p>
        <Navegacion items={items} alNavegar={alNavegar} />
      </div>
      <div className="mt-auto space-y-3">
        {sesion.esApoderado && (
          <div className="rounded-xl border border-salvia-borde bg-salvia p-4">
            <p className="flex items-center gap-2 font-semibold text-bosque-900">
              <LifeBuoy className="size-5" aria-hidden /> ¿Necesitas ayuda?
            </p>
            <p className="mt-1 text-[0.92rem] text-tenue">
              Secretaría te atiende por teléfono si tienes dudas con la matrícula.
            </p>
            <Boton tam="sm" variante="secundario" icono={Phone} className="mt-3 w-full" onClick={alAyuda}>
              Ver teléfono
            </Boton>
          </div>
        )}
        <button type="button" onClick={() => sesion.cerrarSesion()} className="flex min-h-12 w-full items-center gap-3 rounded-lg px-3 font-medium text-tenue hover:bg-fondo hover:text-tinta">
          <LogOut className="size-5" aria-hidden /> Cerrar sesión
        </button>
        <p className="px-3 text-[0.8rem] text-sutil">© {new Date().getFullYear()} Colegio Santo Domingo</p>
      </div>
    </div>
  )
}

const SECRETARIA = {
  telefono: (import.meta.env.VITE_SECRETARIA_TELEFONO || '').trim(),
  whatsapp: (import.meta.env.VITE_SECRETARIA_WHATSAPP || '').replace(/\D/g, ''),
  horario: (import.meta.env.VITE_SECRETARIA_HORARIO || '').trim(),
}

/** Contacto rápido con Secretaría para el apoderado. */
function AyudaSecretaria({ abierto, alCerrar }) {
  const { telefono, whatsapp, horario } = SECRETARIA
  const marcar = telefono.replace(/[^\d+]/g, '')
  return (
    <Modal abierto={abierto} alCerrar={alCerrar} titulo="Atención de Secretaría">
      {telefono ? (
        <div className="text-center">
          <p className="text-tenue">Llama o escribe a Secretaría académica</p>
          <a href={`tel:${marcar}`} className="mt-2 block font-display text-[2.4rem] leading-tight text-bosque-900 tabular hover:underline">
            {telefono}
          </a>
          {horario && (
            <p className="mt-2 flex items-center justify-center gap-1.5 text-tenue">
              <Clock className="size-4" aria-hidden /> {horario}
            </p>
          )}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <a href={`tel:${marcar}`} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-bosque-700 px-5 font-semibold text-white hover:bg-bosque-800">
              <Phone className="size-5" aria-hidden /> Llamar
            </a>
            {whatsapp && (
              <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-bosque-200 bg-white px-5 font-semibold text-bosque-800 hover:bg-bosque-50">
                <MessageCircle className="size-5" aria-hidden /> Escribir por WhatsApp
              </a>
            )}
          </div>
        </div>
      ) : (
        <p>Acércate a Secretaría académica en el colegio y con gusto te ayudarán con la matrícula.</p>
      )}
      <p className="mt-6 border-t border-linea pt-4 text-[0.92rem] text-sutil">
        Ten a la mano el DNI del estudiante para que te atiendan más rápido.
      </p>
    </Modal>
  )
}

function Notificaciones({ abierto, alCerrar, alCambiarNoLeidas }) {
  const [estado, setEstado] = useState({ cargando: true })
  const cargar = useCallback(async () => {
    setEstado({ cargando: true })
    try {
      const { data } = await notificacionesApi.listar({ size: 20 })
      setEstado({ lista: data || [] })
      alCambiarNoLeidas((data || []).filter((n) => !n.leida).length)
    } catch (error) {
      setEstado({ error })
    }
  }, [alCambiarNoLeidas])

  useEffect(() => { if (abierto) cargar() }, [abierto, cargar])

  async function marcar(n) {
    if (n.leida) return
    try {
      await notificacionesApi.marcarLeida(n.id)
      setEstado((e) => {
        const lista = e.lista.map((x) => (x.id === n.id ? { ...x, leida: true } : x))
        alCambiarNoLeidas(lista.filter((x) => !x.leida).length)
        return { lista }
      })
    } catch { /* se mantiene sin leer */ }
  }

  return (
    <Modal abierto={abierto} alCerrar={alCerrar} titulo="Tus notificaciones">
      {estado.cargando && <Cargando />}
      <ErrorApi error={estado.error} />
      {estado.lista?.length === 0 && <Vacio icono={Bell} titulo="No tienes notificaciones">Te avisaremos aquí cuando tu matrícula avance.</Vacio>}
      {estado.lista?.length > 0 && (
        <ul className="space-y-2">
          {estado.lista.map((n) => (
            <li key={n.id}>
              <button
                type="button"
                onClick={() => marcar(n)}
                className={cx('w-full rounded-lg border px-4 py-3 text-left', n.leida ? 'border-linea bg-white' : 'border-bosque-200 bg-bosque-50')}
              >
                <p className={cx(!n.leida && 'font-semibold')}>{n.mensaje}</p>
                <p className="mt-1 text-[0.85rem] text-sutil">
                  {fechaHora(n.fechaEnvio)}{!n.leida && ' · Toca para marcar como leída'}
                </p>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 text-[0.88rem] text-sutil">También enviamos estos avisos a tu correo registrado.</p>
    </Modal>
  )
}

function AvisoInactividad({ restante, seguir, salir }) {
  if (restante === null) return null
  const seg = Math.max(0, Math.ceil(restante / 1000))
  const mmss = `${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, '0')}`
  return (
    <Modal
      abierto
      titulo="¿Sigues ahí?"
      pie={<>
        <Boton variante="secundario" onClick={() => salir()}>Cerrar sesión</Boton>
        <Boton onClick={seguir}>Seguir conectado</Boton>
      </>}
    >
      <p>Por tu seguridad, cerraremos la sesión en <strong className="tabular">{mmss}</strong> si no hay actividad.</p>
    </Modal>
  )
}

export function Portal() {
  const sesion = useSesion()
  const items = menuPara(sesion)
  const [menuAbierto, setMenuAbierto] = useState(false)
  const [notifAbiertas, setNotifAbiertas] = useState(false)
  const [ayuda, setAyuda] = useState(false)
  const [noLeidas, setNoLeidas] = useState(0)
  const { pathname } = useLocation()
  const actual = [...items].reverse().find((i) => (i.fin ? pathname === i.a : pathname.startsWith(i.a)))

  useEffect(() => {
    notificacionesApi.listar({ size: 20 })
      .then(({ data }) => setNoLeidas((data || []).filter((n) => !n.leida).length))
      .catch(() => {})
  }, [])

  useEffect(() => { window.scrollTo(0, 0) }, [pathname])

  const u = sesion.usuario
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[17rem_1fr] lg:bg-[linear-gradient(to_right,white_17rem,transparent_17rem)]">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2">
        Saltar al contenido
      </a>

      <aside className="sticky top-0 hidden h-dvh overflow-y-auto border-r border-linea bg-white lg:block">
        <Lateral items={items} sesion={sesion} alAyuda={() => setAyuda(true)} />
      </aside>

      {menuAbierto && (
        <div className="fixed inset-0 z-40 bg-bosque-950/40 lg:hidden" onClick={() => setMenuAbierto(false)}>
          <aside className="h-full w-[18rem] max-w-[85vw] overflow-y-auto bg-white" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-end px-3 pt-3">
              <button type="button" className="rounded-lg p-2" onClick={() => setMenuAbierto(false)} aria-label="Cerrar menú"><X className="size-6" /></button>
            </div>
            <Lateral items={items} sesion={sesion} alNavegar={() => setMenuAbierto(false)} alAyuda={() => { setMenuAbierto(false); setAyuda(true) }} />
          </aside>
        </div>
      )}

      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-linea bg-white/95 px-4 backdrop-blur sm:px-6">
          <button type="button" className="-ml-1 rounded-lg p-2 lg:hidden" onClick={() => setMenuAbierto(true)} aria-label="Abrir menú">
            <Menu className="size-6" />
          </button>
          <p className="truncate text-tenue">
            <span className="hidden sm:inline">Portal de matrícula / </span>
            <span className="font-semibold text-tinta">{actual?.texto || 'Inicio'}</span>
          </p>
          <div className="ml-auto flex items-center gap-2 sm:gap-4">
            <span className="hidden items-center gap-1.5 text-[0.9rem] text-sutil md:flex">
              <ShieldCheck className="size-4 text-bosque-600" aria-hidden /> Sesión segura
            </span>
            <button
              type="button"
              onClick={() => setNotifAbiertas(true)}
              className="relative rounded-lg p-2.5 text-tenue hover:bg-fondo"
              aria-label={noLeidas ? `Notificaciones, ${noLeidas} sin leer` : 'Notificaciones'}
            >
              <Bell className="size-5" />
              {noLeidas > 0 && <span className="absolute right-1.5 top-1.5 size-2.5 rounded-full border-2 border-white bg-ladrillo" />}
            </button>
            <div className="flex items-center gap-2.5">
              <span className="flex size-10 items-center justify-center rounded-full bg-bosque-100 font-semibold text-bosque-800" aria-hidden>
                {iniciales(u.nombre)}
              </span>
              <div className="hidden leading-tight sm:block">
                <p className="font-semibold">{u.nombre}</p>
                <p className="text-[0.85rem] text-sutil">{ROL[u.rol] || u.rol}</p>
              </div>
            </div>
          </div>
        </header>

        <main id="contenido" className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-8 sm:py-10">
          <Outlet />
        </main>
      </div>

      <Notificaciones abierto={notifAbiertas} alCerrar={() => setNotifAbiertas(false)} alCambiarNoLeidas={setNoLeidas} />
      <AyudaSecretaria abierto={ayuda} alCerrar={() => setAyuda(false)} />
      <AvisoInactividad restante={sesion.restante} seguir={sesion.seguirConectado} salir={sesion.cerrarSesion} />
    </div>
  )
}
