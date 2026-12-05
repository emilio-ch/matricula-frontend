import { createContext, useCallback, useContext, useState } from 'react'
import { CheckCircle2, X, XCircle } from 'lucide-react'

const Ctx = createContext(() => {})
const PushCtx = createContext(() => {})

/**
 * Mensajes breves de confirmación ("Datos guardados") abajo al centro, y notificaciones push
 * (tarjetas con título e ícono) abajo a la derecha, p. ej. "Código enviado por correo".
 */
export function AvisosProvider({ children }) {
  const [lista, setLista] = useState([])
  const [push, setPush] = useState([])

  const avisar = useCallback((texto, tipo = 'exito') => {
    const id = Math.random()
    setLista((l) => [...l, { id, texto, tipo }])
    setTimeout(() => setLista((l) => l.filter((a) => a.id !== id)), 4500)
  }, [])

  const cerrarPush = useCallback((id) => setPush((l) => l.filter((p) => p.id !== id)), [])
  const notificar = useCallback(({ titulo, texto, icono, retraso = 0, duracion = 9000 }) => {
    const id = Math.random()
    setTimeout(() => {
      setPush((l) => [...l, { id, titulo, texto, icono }])
      setTimeout(() => cerrarPush(id), duracion)
    }, retraso)
  }, [cerrarPush])

  return (
    <Ctx.Provider value={avisar}>
      <PushCtx.Provider value={notificar}>
        {children}
        <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4" aria-live="polite">
          {lista.map((a) => (
            <div key={a.id} className="aparecer flex items-center gap-2.5 rounded-lg bg-bosque-950 px-4 py-3 text-white shadow-lg">
              {a.tipo === 'error' ? <XCircle className="size-5 text-[#f3a59f]" aria-hidden /> : <CheckCircle2 className="size-5 text-bosque-200" aria-hidden />}
              {a.texto}
            </div>
          ))}
        </div>
        <div className="pointer-events-none fixed bottom-4 right-4 z-[70] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-3" aria-live="polite">
          {push.map(({ id, titulo, texto, icono: Icono }) => (
            <div key={id} role="status" className="aparecer pointer-events-auto flex items-start gap-3 rounded-xl border border-linea bg-white p-4 shadow-xl">
              {Icono && (
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-bosque-100 text-bosque-800">
                  <Icono className="size-5" aria-hidden />
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-bosque-950">{titulo}</p>
                <p className="mt-0.5 text-[0.95rem] text-tenue">{texto}</p>
              </div>
              <button type="button" onClick={() => cerrarPush(id)} aria-label="Cerrar notificación"
                className="-m-1 rounded-md p-1 text-tenue hover:bg-salvia hover:text-bosque-950">
                <X className="size-4" aria-hidden />
              </button>
            </div>
          ))}
        </div>
      </PushCtx.Provider>
    </Ctx.Provider>
  )
}

export const useAvisos = () => useContext(Ctx)
/** notificar({ titulo, texto, icono, retraso?, duracion? }) → tarjeta push abajo a la derecha. */
export const useNotificacionPush = () => useContext(PushCtx)
