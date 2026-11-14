import { Check } from 'lucide-react'
import { useEstudiantes } from '../lib/EstudiantesContext'
import { PASOS, estadoEstudiante, pasosCompletos } from '../lib/progreso'
import { iniciales, nivel } from '../lib/formato'
import { Insignia, Selector, cx } from './ui'

/** Solo aparece cuando el apoderado tiene más de un estudiante vinculado. */
export function SelectorEstudiante({ className }) {
  const { lista, actual, seleccionar } = useEstudiantes()
  if (lista.length < 2) return null
  return (
    <label className={cx('flex flex-wrap items-center gap-3', className)}>
      <span className="font-semibold">Estudiante</span>
      <span className="min-w-60">
        <Selector value={actual?.id} onChange={(e) => seleccionar(Number(e.target.value))}>
          {lista.map((e) => <option key={e.id} value={e.id}>{e.nombres} {e.apellidos}</option>)}
        </Selector>
      </span>
    </label>
  )
}

export function FichaEstudiante({ estudiante }) {
  const est = estadoEstudiante(estudiante)
  const m = estudiante.matriculaActual
  const g = estudiante.gradoDestino
  return (
    <div>
      <div className="flex items-start gap-4">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-xl border border-salvia-borde bg-salvia font-display text-xl text-bosque-800" aria-hidden>
          {iniciales(`${estudiante.nombres} ${estudiante.apellidos}`)}
        </span>
        <div className="min-w-0">
          <p className="text-xl font-semibold">{estudiante.nombres} {estudiante.apellidos}</p>
          <p className="text-tenue">DNI {estudiante.dni}</p>
          <Insignia tono={est.tono} className="mt-2">{est.texto}</Insignia>
        </div>
      </div>
      <dl className="mt-5 grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-linea bg-linea sm:grid-cols-3">
        {[
          ['Nivel educativo', nivel(g?.nivel)],
          ['Grado', g?.nombre || 'Por asignar'],
          ['Sección', m?.seccionNombre || 'Por seleccionar'],
        ].map(([k, v]) => (
          <div key={k} className="bg-fondo px-4 py-3">
            <dt className="text-[0.88rem] text-sutil">{k}</dt>
            <dd className="font-semibold">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

/** Recorrido de 4 pasos; horizontal en pantallas anchas y vertical en el celular. */
export function LineaPasos({ estudiante, actual }) {
  const hechos = pasosCompletos(estudiante)
  return (
    <ol className="grid gap-4 sm:grid-cols-4 sm:gap-2">
      {PASOS.map((p, i) => {
        const hecho = i < (actual === undefined ? hechos : Math.max(hechos, actual))
        const enCurso = actual === undefined ? i === hechos : i === actual
        return (
          <li key={p.id} className="flex items-start gap-3 sm:flex-col sm:gap-2">
            <div className="flex items-center gap-2 sm:w-full">
              <span
                className={cx(
                  'flex size-10 shrink-0 items-center justify-center rounded-full border-2 font-semibold tabular',
                  hecho ? 'border-bosque-700 bg-bosque-700 text-white'
                    : enCurso ? 'border-bosque-700 bg-white text-bosque-800'
                      : 'border-linea bg-white text-sutil',
                )}
                aria-hidden
              >
                {hecho ? <Check className="size-5" /> : i + 1}
              </span>
              {i < PASOS.length - 1 && (
                <span className={cx('hidden h-0.5 flex-1 rounded sm:block', hecho ? 'bg-bosque-700' : 'bg-linea')} aria-hidden />
              )}
            </div>
            <div>
              <p className={cx('font-semibold', !hecho && !enCurso && 'text-tenue')}>{p.titulo}</p>
              <p className="text-[0.9rem] text-sutil">
                <span className="sr-only">Paso {i + 1}: </span>
                {hecho ? 'Completado' : enCurso ? 'En curso' : 'Pendiente'}
              </p>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

/** Barra de ocupación de una sección: matriculados, reservas vigentes y vacantes. */
export function Medidor({ aforo, ocupadas, reservadas, compacto }) {
  const pct = (n) => `${aforo ? Math.min(100, (n / aforo) * 100) : 0}%`
  return (
    <div>
      <div className="flex h-2.5 overflow-hidden rounded-full bg-[#e6ebe7]" role="img"
        aria-label={`${ocupadas} matriculados y ${reservadas} reservas de ${aforo} vacantes`}>
        <span className="bg-bosque-700" style={{ width: pct(ocupadas) }} />
        <span className="bg-bosque-200" style={{ width: pct(reservadas) }} />
      </div>
      {!compacto && (
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[0.85rem] text-tenue">
          <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-bosque-700" />{ocupadas} matriculados</span>
          <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-bosque-200" />{reservadas} reservas</span>
        </div>
      )}
    </div>
  )
}
