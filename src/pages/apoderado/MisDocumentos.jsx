import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, FileCheck2 } from 'lucide-react'
import { useEstudiantes } from '../../lib/EstudiantesContext'
import { matriculasApi } from '../../api/servicios'
import { Boton, Cargando, Encabezado, ErrorApi, Insignia, Tarjeta, Vacio } from '../../components/ui'
import { useAvisos } from '../../components/Avisos'
import { ESTADO_MATRICULA, fecha, soles } from '../../lib/formato'

function MatriculasDe({ estudiante }) {
  const avisar = useAvisos()
  const [estado, setEstado] = useState({ cargando: true })
  const [bajando, setBajando] = useState(null)

  useEffect(() => {
    matriculasApi.porEstudiante(estudiante.id).then((lista) => setEstado({ lista })).catch((error) => setEstado({ error }))
  }, [estudiante.id])

  async function bajar(m) {
    setBajando(m.matriculaId)
    try { await matriculasApi.constancia(m.matriculaId) } catch (e) { avisar(e.message, 'error') } finally { setBajando(null) }
  }

  return (
    <Tarjeta titulo={`${estudiante.nombres} ${estudiante.apellidos}`} cuerpo="p-0">
      {estado.cargando && <Cargando className="px-6" />}
      <ErrorApi error={estado.error} className="m-5" />
      {estado.lista?.length === 0 && (
        <Vacio icono={FileCheck2} titulo="Aún no hay documentos"
          accion={<Link to="/matricula" className="font-semibold text-bosque-800 underline underline-offset-4">Iniciar matrícula</Link>}>
          La constancia aparecerá aquí cuando se confirme el pago de la matrícula.
        </Vacio>
      )}
      {estado.lista?.length > 0 && (
        <ul className="divide-y divide-linea">
          {estado.lista.map((m) => {
            const e = ESTADO_MATRICULA[m.estado]
            return (
              <li key={m.matriculaId} className="flex flex-wrap items-center gap-4 px-5 py-4 sm:px-6">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">Matrícula {m.periodoAcademico} · {m.gradoNombre}, sección {m.seccionNombre}</p>
                  <p className="text-[0.92rem] text-sutil">
                    {m.estado === 'MATRICULADO' ? `Confirmada el ${fecha(m.fechaMatricula)}` : `Reservada el ${fecha(m.fechaReserva)}`} · {soles(m.monto)}
                  </p>
                </div>
                <Insignia tono={e.tono}>{e.texto}</Insignia>
                {m.constanciaDisponible && (
                  <Boton tam="sm" icono={Download} cargando={bajando === m.matriculaId} onClick={() => bajar(m)}>Constancia PDF</Boton>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </Tarjeta>
  )
}

/** CU-12: descarga de constancias. */
export default function MisDocumentos() {
  const { lista, cargando, error } = useEstudiantes()
  if (cargando) return <Cargando />
  return (
    <>
      <Encabezado titulo="Mis documentos" bajada="Constancias de matrícula e historial de reservas de tus estudiantes." />
      <ErrorApi error={error} />
      <div className="space-y-6">
        {lista.map((e) => <MatriculasDe key={e.id} estudiante={e} />)}
      </div>
    </>
  )
}
