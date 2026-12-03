import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AlertTriangle, CheckCircle2, Info, Loader2, X, XCircle } from 'lucide-react'

export function cx(...c) {
  return c.filter(Boolean).join(' ')
}

/* ---------- Botones ---------- */
const VARIANTES = {
  primario: 'bg-bosque-700 text-white hover:bg-bosque-800 disabled:bg-bosque-700/50',
  claro: 'bg-crema text-bosque-950 hover:bg-white',
  secundario: 'bg-white text-bosque-800 border border-bosque-200 hover:bg-bosque-50',
  fantasma: 'text-bosque-800 hover:bg-bosque-100',
  peligro: 'bg-ladrillo text-white hover:bg-[#8a2823]',
}

export function Boton({ variante = 'primario', cargando, icono: Icono, children, className, tam = 'md', ...props }) {
  return (
    <button
      type="button"
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors disabled:cursor-not-allowed',
        tam === 'sm' ? 'min-h-10 px-3.5 text-[0.9rem]' : 'min-h-12 px-5 text-base',
        VARIANTES[variante],
        className,
      )}
      disabled={cargando || props.disabled}
      {...props}
    >
      {cargando ? <Loader2 className="size-5 animate-spin" aria-hidden /> : Icono && <Icono className="size-5" aria-hidden />}
      {children}
    </button>
  )
}

/* ---------- Superficies ---------- */
export function Tarjeta({ titulo, accion, children, className, cuerpo = 'p-5 sm:p-6' }) {
  return (
    <section className={cx('rounded-xl border border-linea bg-superficie', className)}>
      {titulo && (
        <header className="flex items-center justify-between gap-3 border-b border-linea px-5 py-4 sm:px-6">
          <h2 className="text-lg font-semibold text-tinta">{titulo}</h2>
          {accion}
        </header>
      )}
      <div className={cuerpo}>{children}</div>
    </section>
  )
}

export function Encabezado({ titulo, bajada, accion, contexto }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        {contexto && <p className="mb-1 text-[0.95rem] font-medium text-bosque-700">{contexto}</p>}
        <h1 className="font-display text-[2.4rem] font-normal leading-[1.1] text-tinta sm:text-5xl">{titulo}</h1>
        {bajada && <p className="mt-3 text-lg text-tenue">{bajada}</p>}
      </div>
      {accion}
    </div>
  )
}

/* ---------- Estado ---------- */
const TONOS = {
  bosque: 'bg-bosque-100 text-bosque-800',
  ambar: 'bg-ambar-50 text-ambar',
  ladrillo: 'bg-ladrillo-50 text-ladrillo',
  cielo: 'bg-cielo-50 text-cielo',
  neutro: 'bg-[#eef1ef] text-tenue',
}

export function Insignia({ tono = 'neutro', children, className }) {
  return (
    <span className={cx('inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[0.85rem] font-semibold', TONOS[tono], className)}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {children}
    </span>
  )
}

const ICONO_AVISO = { info: Info, exito: CheckCircle2, alerta: AlertTriangle, error: XCircle }
const ESTILO_AVISO = {
  info: 'bg-cielo-50 text-cielo border-[#cfe2ee]',
  exito: 'bg-bosque-50 text-bosque-800 border-bosque-200',
  alerta: 'bg-ambar-50 text-ambar border-[#f0dfb8]',
  error: 'bg-ladrillo-50 text-ladrillo border-[#f1cfcb]',
}

export function Aviso({ tipo = 'info', titulo, children, accion, className }) {
  const Icono = ICONO_AVISO[tipo]
  return (
    <div role={tipo === 'error' ? 'alert' : 'status'} className={cx('flex gap-3 rounded-lg border p-4', ESTILO_AVISO[tipo], className)}>
      <Icono className="mt-0.5 size-5 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1">
        {titulo && <p className="font-semibold">{titulo}</p>}
        {children && <div className="text-tinta/85">{children}</div>}
        {accion && <div className="mt-3">{accion}</div>}
      </div>
    </div>
  )
}

/** Muestra un ApiError con su mensaje y detalles de validación. */
export function ErrorApi({ error, titulo, className, accion }) {
  if (!error) return null
  return (
    <Aviso tipo="error" titulo={titulo || error.message} className={className} accion={accion}>
      {titulo && <p>{error.message}</p>}
      {error.detalles?.length > 0 && (
        <ul className="mt-1 list-disc pl-5">
          {error.detalles.map((d) => <li key={d}>{d}</li>)}
        </ul>
      )}
    </Aviso>
  )
}

export function Cargando({ texto = 'Cargando información…', className }) {
  return (
    <div className={cx('flex items-center gap-3 py-10 text-tenue', className)} role="status">
      <Loader2 className="size-5 animate-spin text-bosque-700" aria-hidden />
      {texto}
    </div>
  )
}

export function Vacio({ icono: Icono, titulo, children, accion }) {
  return (
    <div className="flex flex-col items-center px-4 py-12 text-center">
      {Icono && <Icono className="mb-3 size-9 text-bosque-600" aria-hidden />}
      <p className="text-lg font-semibold">{titulo}</p>
      {children && <p className="mt-1 max-w-md text-tenue">{children}</p>}
      {accion && <div className="mt-5">{accion}</div>}
    </div>
  )
}

/* ---------- Formularios ---------- */
export function Campo({ etiqueta, ayuda, error, children, className, opcional }) {
  const id = useId()
  const hijo = typeof children === 'function' ? children({ id, 'aria-invalid': Boolean(error), 'aria-describedby': ayuda || error ? `${id}-d` : undefined }) : children
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block font-semibold text-tinta">
        {etiqueta}
        {opcional && <span className="ml-1 font-normal text-sutil">(opcional)</span>}
      </label>
      {hijo}
      {(ayuda || error) && (
        <p id={`${id}-d`} className={cx('mt-1.5 text-[0.92rem]', error ? 'text-ladrillo' : 'text-sutil')}>
          {error || ayuda}
        </p>
      )}
    </div>
  )
}

export const claseEntrada =
  'block w-full min-h-12 rounded-lg border border-[#c9d2cc] bg-white px-3.5 text-base text-tinta placeholder:text-sutil/80 ' +
  'focus:border-bosque-600 focus:outline-none focus:ring-3 focus:ring-bosque-600/20 aria-[invalid=true]:border-ladrillo disabled:bg-fondo disabled:text-tenue'

export function Entrada(props) {
  return <input className={claseEntrada} {...props} />
}

export function Selector({ children, ...props }) {
  return (
    <select className={cx(claseEntrada, 'pr-9')} {...props}>
      {children}
    </select>
  )
}

export function AreaTexto(props) {
  return <textarea className={cx(claseEntrada, 'min-h-28 py-3')} {...props} />
}

/* ---------- Modal ---------- */
export function Modal({ abierto, alCerrar, titulo, children, pie, ancho = 'max-w-lg' }) {
  const ref = useRef(null)
  const tituloId = useId()
  // Se guarda en una ref para que volver a renderizar el padre no reinicie el efecto (foco y scroll)
  const cerrarRef = useRef(alCerrar)
  cerrarRef.current = alCerrar
  useEffect(() => {
    if (!abierto) return
    const previo = document.activeElement
    const t = setTimeout(() => {
      const r = ref.current
      ;(r?.querySelector('input:not([type=hidden]):not(.sr-only),select,textarea') || r?.querySelector('[role=dialog] h2'))?.focus?.()
    }, 30)
    const esc = (e) => e.key === 'Escape' && cerrarRef.current?.()
    document.addEventListener('keydown', esc)
    document.body.style.overflow = 'hidden'
    return () => {
      clearTimeout(t)
      document.removeEventListener('keydown', esc)
      document.body.style.overflow = ''
      previo?.focus?.()
    }
  }, [abierto])
  if (!abierto) return null
  // Portal a <body>: si un contenedor tiene transform/animación, "fixed" dejaría de cubrir la pantalla
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-bosque-950/45 p-0 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && alCerrar?.()}>
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={tituloId}
        className={cx('aparecer max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white shadow-xl sm:rounded-2xl', ancho)}>
        <div className="flex items-start justify-between gap-4 border-b border-linea px-6 py-4">
          <h2 id={tituloId} tabIndex={-1} className="text-xl font-semibold focus:outline-none">{titulo}</h2>
          {alCerrar && (
            <button data-cerrar type="button" onClick={alCerrar} className="-mr-2 rounded-lg p-2 text-tenue hover:bg-fondo" aria-label="Cerrar">
              <X className="size-5" />
            </button>
          )}
        </div>
        <div className="px-6 py-5">{children}</div>
        {pie && <div className="flex flex-wrap justify-end gap-3 border-t border-linea px-6 py-4">{pie}</div>}
      </div>
    </div>,
    document.body,
  )
}

/* ---------- Tabla y paginación ---------- */
export function Tabla({ columnas, children }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse text-left">
        <thead>
          <tr className="border-b border-linea text-[0.9rem] text-tenue">
            {columnas.map((c) => <th key={c} scope="col" className="px-4 py-3 font-semibold">{c}</th>)}
          </tr>
        </thead>
        <tbody className="[&>tr]:border-b [&>tr]:border-linea [&>tr:last-child]:border-0 [&_td]:px-4 [&_td]:py-3.5">
          {children}
        </tbody>
      </table>
    </div>
  )
}

export function Paginacion({ meta, alCambiar }) {
  if (!meta || meta.totalPages === undefined || meta.totalPages <= 1) return null
  const { page, totalPages, totalElements } = meta
  return (
    <nav className="flex items-center justify-between gap-3 border-t border-linea px-4 py-3 text-[0.92rem] text-tenue" aria-label="Paginación">
      <span>{totalElements} registros · página {page + 1} de {totalPages}</span>
      <div className="flex gap-2">
        <Boton tam="sm" variante="secundario" disabled={page === 0} onClick={() => alCambiar(page - 1)}>Anterior</Boton>
        <Boton tam="sm" variante="secundario" disabled={page + 1 >= totalPages} onClick={() => alCambiar(page + 1)}>Siguiente</Boton>
      </div>
    </nav>
  )
}

/* ---------- Carga de datos ---------- */
export function useCarga(fn, deps = []) {
  const [estado, setEstado] = useState({ datos: null, error: null, cargando: true })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const ejecutar = useCallback(fn, deps)
  const recargar = useCallback(async (silencioso = false) => {
    if (!silencioso) setEstado((e) => ({ ...e, cargando: true, error: null }))
    try {
      const datos = await ejecutar()
      setEstado({ datos, error: null, cargando: false })
      return datos
    } catch (error) {
      setEstado((e) => ({ ...e, error, cargando: false }))
    }
  }, [ejecutar])
  useEffect(() => { recargar() }, [recargar])
  return { ...estado, recargar, setDatos: (d) => setEstado((e) => ({ ...e, datos: typeof d === 'function' ? d(e.datos) : d })) }
}
