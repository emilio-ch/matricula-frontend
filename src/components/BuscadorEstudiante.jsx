import { useState } from 'react'
import { Search } from 'lucide-react'
import { estudiantesApi } from '../api/servicios'
import { Boton, Entrada, ErrorApi, Paginacion, cx } from './ui'

/** Búsqueda de estudiantes por DNI o nombre, para el personal. */
export function BuscadorEstudiante({ alElegir, elegidoId, render }) {
  const [q, setQ] = useState('')
  const [estado, setEstado] = useState({})
  const [ultima, setUltima] = useState('')

  async function buscar(texto, page = 0) {
    setEstado((e) => ({ ...e, cargando: true, error: null }))
    try {
      const r = await estudiantesApi.listar({ q: texto, page, size: 10 })
      setEstado({ lista: r.data, meta: r.meta })
      setUltima(texto)
    } catch (error) {
      setEstado({ error })
    }
  }

  return (
    <div>
      <form onSubmit={(e) => { e.preventDefault(); buscar(q.trim()) }} className="flex gap-3" role="search">
        <label htmlFor="buscar-est" className="sr-only">DNI o nombre del estudiante</label>
        <div className="flex-1"><Entrada id="buscar-est" value={q} onChange={(e) => setQ(e.target.value)} placeholder="DNI o nombre del estudiante" /></div>
        <Boton type="submit" icono={Search} cargando={estado.cargando}>Buscar</Boton>
      </form>
      <ErrorApi error={estado.error} className="mt-4" />
      {estado.lista && (
        estado.lista.length === 0
          ? <p className="mt-4 text-tenue">No encontramos estudiantes con “{ultima}”.</p>
          : (
            <div className="mt-4 overflow-hidden rounded-lg border border-linea">
              <ul className="divide-y divide-linea">
                {estado.lista.map((e) => (
                  <li key={e.id}>
                    {render ? render(e) : (
                      <button type="button" onClick={() => alElegir(e)}
                        className={cx('flex w-full flex-wrap items-center gap-x-4 px-4 py-3 text-left hover:bg-bosque-50', elegidoId === e.id && 'bg-bosque-50')}>
                        <span className="flex-1 font-semibold">{e.nombres} {e.apellidos}</span>
                        <span className="text-tenue">DNI {e.dni}</span>
                        <span className="text-tenue">{e.gradoDestino?.nombre || 'Sin grado'}</span>
                      </button>
                    )}
                  </li>
                ))}
              </ul>
              <Paginacion meta={estado.meta} alCambiar={(p) => buscar(ultima, p)} />
            </div>
          )
      )}
    </div>
  )
}
