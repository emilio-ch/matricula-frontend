import { useEffect, useState } from 'react'
import { useSesion } from '../../auth/SesionContext'
import { estudiantesApi } from '../../api/servicios'
import { Cargando, Encabezado, ErrorApi, Insignia, Modal, Tarjeta } from '../../components/ui'
import { BuscadorEstudiante } from '../../components/BuscadorEstudiante'
import { FichaEstudiante } from '../../components/estudiante'
import { ESTADO_MATRICULA, fecha, fechaHora, soles } from '../../lib/formato'

function Fila({ k, v }) {
  return (
    <div className="flex justify-between gap-4 px-4 py-2.5">
      <dt className="text-tenue">{k}</dt>
      <dd className="text-right font-semibold">{v || '—'}</dd>
    </div>
  )
}

function Detalle({ estudiante: e }) {
  const { puede } = useSesion()
  const [deudas, setDeudas] = useState(null)
  useEffect(() => {
    if (!puede('CONSULTAR_DEUDAS')) return
    setDeudas({ cargando: true })
    estudiantesApi.deudas(e.id).then((d) => setDeudas({ d })).catch((error) => setDeudas({ error }))
  }, [e.id, puede])

  const m = e.matriculaActual
  const ap = e.apoderado
  return (
    <div className="space-y-6">
      <FichaEstudiante estudiante={e} />
      <dl className="divide-y divide-linea rounded-lg border border-linea">
        <Fila k="Fecha de nacimiento" v={fecha(e.fechaNacimiento)} />
        <Fila k="Condición" v={e.condicion === 'NO_REGULAR' ? `No regular${e.excepcionAprobada ? ' (excepción aprobada)' : ''}` : 'Regular'} />
        <Fila k="Apoderado" v={ap && `${ap.nombres} ${ap.apellidos} · DNI ${ap.dni}`} />
        <Fila k="Teléfono" v={e.telefono || ap?.telefono} />
        <Fila k="Correo" v={e.correo || ap?.correo} />
      </dl>
      {m && (
        <div>
          <h3 className="mb-2 font-semibold">Matrícula vigente</h3>
          <dl className="divide-y divide-linea rounded-lg border border-linea">
            <Fila k="Estado" v={<Insignia tono={ESTADO_MATRICULA[m.estado].tono}>{ESTADO_MATRICULA[m.estado].texto}</Insignia>} />
            <Fila k="Sección" v={`${m.gradoNombre} · ${m.seccionNombre}`} />
            <Fila k="Código de pago" v={m.codigoPago} />
            <Fila k="Monto" v={soles(m.monto)} />
            <Fila k={m.estado === 'MATRICULADO' ? 'Confirmada' : 'Vence'} v={fechaHora(m.estado === 'MATRICULADO' ? m.fechaMatricula : m.fechaExpiracion)} />
          </dl>
        </div>
      )}
      {deudas && (
        <div>
          <h3 className="mb-2 font-semibold">Deudas del año anterior</h3>
          {deudas.cargando && <Cargando className="py-3" texto="Consultando CUBICOL…" />}
          <ErrorApi error={deudas.error} />
          {deudas.d && (deudas.d.puedeContinuar
            ? <Insignia tono="bosque">Sin deudas pendientes</Insignia>
            : <Insignia tono="ladrillo">Debe {soles(deudas.d.totalPendiente)}</Insignia>)}
        </div>
      )}
    </div>
  )
}

/** CU-2 para el personal: consulta de estudiantes. */
export default function Estudiantes() {
  const [elegido, setElegido] = useState(null)
  return (
    <>
      <Encabezado titulo="Estudiantes" bajada="Busca por DNI o por nombre para ver su ficha y el estado de su matrícula." />
      <Tarjeta>
        <BuscadorEstudiante alElegir={setElegido} elegidoId={elegido?.id} />
      </Tarjeta>
      <Modal abierto={Boolean(elegido)} alCerrar={() => setElegido(null)} titulo="Ficha del estudiante" ancho="max-w-2xl">
        {elegido && <Detalle estudiante={elegido} />}
      </Modal>
    </>
  )
}
