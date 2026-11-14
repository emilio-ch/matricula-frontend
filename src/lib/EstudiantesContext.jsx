import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { estudiantesApi } from '../api/servicios'

const Ctx = createContext(null)
const CLAVE = 'sdj.estudiante'

/** Estudiantes vinculados al apoderado y el que está seleccionado en el portal. */
export function EstudiantesProvider({ children }) {
  const [lista, setLista] = useState([])
  const [seleccionadoId, setSeleccionadoId] = useState(() => Number(sessionStorage.getItem(CLAVE)) || null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)

  const recargar = useCallback(async () => {
    try {
      const { data } = await estudiantesApi.listar({ size: 50 })
      setLista(data || [])
      setError(null)
      return data
    } catch (e) {
      setError(e)
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => { recargar() }, [recargar])

  const seleccionar = (id) => {
    setSeleccionadoId(id)
    sessionStorage.setItem(CLAVE, id)
  }

  /** Reemplaza un estudiante tras una operación (p. ej. contacto actualizado o reserva creada). */
  const actualizar = (est) => setLista((l) => l.map((e) => (e.id === est.id ? est : e)))

  const actual = lista.find((e) => e.id === seleccionadoId) || lista[0] || null

  return (
    <Ctx.Provider value={{ lista, actual, seleccionar, cargando, error, recargar, actualizar }}>
      {children}
    </Ctx.Provider>
  )
}

export const useEstudiantes = () => useContext(Ctx)
