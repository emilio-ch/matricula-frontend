import { useEffect, useMemo } from 'react'
import { RefreshCw } from 'lucide-react'
import { adminApi } from '../../api/servicios'
import { Boton, Cargando, Encabezado, ErrorApi, Insignia, Tarjeta, useCarga } from '../../components/ui'
import { Medidor } from '../../components/estudiante'
import { estadoSeccion, nivel } from '../../lib/formato'

function Indicador({ etiqueta, valor, nota }) {
  return (
    <div className="bg-white px-5 py-4">
      <p className="text-tenue">{etiqueta}</p>
      <p className="mt-1 font-display text-4xl leading-none tabular">{valor}</p>
      {nota && <p className="mt-1.5 text-[0.88rem] text-sutil">{nota}</p>}
    </div>
  )
}

/** CU-20: dashboard de aforo en tiempo real. */
export default function PanelAforo() {
  const { datos: d, error, cargando, recargar } = useCarga(() => adminApi.dashboard(), [])

  useEffect(() => {
    const t = setInterval(() => recargar(true), 15_000)
    return () => clearInterval(t)
  }, [recargar])

  const grupos = useMemo(() => {
    const m = new Map()
    d?.porSeccion?.forEach((s) => {
      const k = `${nivel(s.nivel)} · ${s.gradoNombre}`
      m.set(k, [...(m.get(k) || []), s])
    })
    return [...m.entries()]
  }, [d])

  const ocupacion = d?.aforoTotal ? Math.round(((d.matriculados + d.reservasPendientes) / d.aforoTotal) * 100) : 0

  return (
    <>
      <Encabezado
        contexto={d ? `Periodo ${d.periodo}` : undefined}
        titulo="Panel de aforo"
        bajada="Ocupación de cada sección, con matrículas confirmadas y reservas que aún esperan pago."
        accion={<Boton variante="secundario" icono={RefreshCw} onClick={() => recargar()} cargando={cargando && Boolean(d)}>Actualizar</Boton>}
      />
      {cargando && !d && <Cargando />}
      <ErrorApi error={error} className="mb-6" />
      {d && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-linea bg-linea lg:grid-cols-4">
            <Indicador etiqueta="Matriculados" valor={d.matriculados} nota={`${d.matriculadosHoy} hoy`} />
            <Indicador etiqueta="Reservas por pagar" valor={d.reservasPendientes} nota="Vencen a las 48 h" />
            <Indicador etiqueta="Vacantes libres" valor={d.vacantesDisponibles} nota={`De un aforo total de ${d.aforoTotal}`} />
            <Indicador etiqueta="Ocupación" valor={`${ocupacion}%`} nota={`${d.seccionesAbiertas} de ${d.seccionesTotal} secciones abiertas`} />
          </div>

          {grupos.map(([grado, secciones]) => (
            <Tarjeta key={grado} titulo={grado} cuerpo="p-0">
              <ul className="divide-y divide-linea">
                {secciones.map((s) => (
                  <li key={s.seccionId} className="grid items-center gap-3 px-5 py-4 sm:grid-cols-[13rem_1fr_11rem] sm:px-6">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="font-display text-2xl">{s.seccionNombre}</span>
                      {(() => {
                        const e = estadoSeccion(s.estado, s.vacantes, s.reservasPendientes)
                        return e.tono !== 'bosque' && <Insignia tono={e.tono} className="whitespace-nowrap">{e.texto}</Insignia>
                      })()}
                    </div>
                    <Medidor aforo={s.aforoMaximo} ocupadas={s.matriculados} reservadas={s.reservasPendientes} />
                    <p className="text-right sm:text-left">
                      <strong className={s.vacantes === 0 ? 'text-ladrillo' : ''}>{s.vacantes} {s.vacantes === 1 ? 'vacante' : 'vacantes'}</strong>
                      <span className="text-sutil"> de {s.aforoMaximo}</span>
                      <span className="block text-[0.88rem] text-sutil">
                        {s.estado === 'ABIERTA' && s.vacantes === 0 && s.reservasPendientes > 0
                          ? `${s.reservasPendientes} ${s.reservasPendientes === 1 ? 'pago' : 'pagos'} por validar`
                          : `${Math.round(s.porcentajeOcupacion)}% ocupado`}
                      </span>
                    </p>
                  </li>
                ))}
              </ul>
            </Tarjeta>
          ))}
        </div>
      )}
    </>
  )
}
