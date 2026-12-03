import { createContext, useCallback, useContext, useState } from 'react'
import { CheckCircle2, XCircle } from 'lucide-react'

const Ctx = createContext(() => {})

/** Mensajes breves de confirmación ("Datos guardados") en la esquina inferior. */
export function AvisosProvider({ children }) {
  const [lista, setLista] = useState([])
  const avisar = useCallback((texto, tipo = 'exito') => {
    const id = Math.random()
    setLista((l) => [...l, { id, texto, tipo }])
    setTimeout(() => setLista((l) => l.filter((a) => a.id !== id)), 4500)
  }, [])
  return (
    <Ctx.Provider value={avisar}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4" aria-live="polite">
        {lista.map((a) => (
          <div key={a.id} className="aparecer flex items-center gap-2.5 rounded-lg bg-bosque-950 px-4 py-3 text-white shadow-lg">
            {a.tipo === 'error' ? <XCircle className="size-5 text-[#f3a59f]" aria-hidden /> : <CheckCircle2 className="size-5 text-bosque-200" aria-hidden />}
            {a.texto}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  )
}

export const useAvisos = () => useContext(Ctx)
