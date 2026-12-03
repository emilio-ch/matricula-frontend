import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CalendarCheck, CheckCircle2, Clock, Download, GraduationCap, Lock, ShieldCheck } from 'lucide-react'
import { useSesion } from '../../auth/SesionContext'
import { useEstudiantes } from '../../lib/EstudiantesContext'
import { estudiantesApi, matriculasApi } from '../../api/servicios'
import { Boton, Cargando, ErrorApi, Insignia, Tarjeta, Vacio } from '../../components/ui'
import { FichaEstudiante, LineaPasos, SelectorEstudiante } from '../../components/estudiante'
import { useAvisos } from '../../components/Avisos'
import { PERIODO, fechaHora, matriculado, primerNombre, soles } from '../../lib/formato'
import { pasosCompletos } from '../../lib/progreso'

function Bienvenida({ nombre }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="mb-2 text-[0.95rem] font-medium text-bosque-700">Año académico {PERIODO}</p>
        <h1 className="font-display text-5xl leading-none sm:text-6xl">Hola, {primerNombre(nombre)}</h1>
        <p className="mt-3 text-lg text-tenue">Un nuevo año para aprender, crecer y descubrir.</p>
      </div>
      <span className="flex items-center gap-2 rounded-full border border-linea bg-white px-4 py-2 text-[0.92rem] text-tenue">
        <CalendarCheck className="size-4 text-bosque-700" aria-hidden /> Matrícula abierta · {PERIODO}
      </span>
    </div>
  )
}

/** Tarjeta principal: cambia según el punto en que está la matrícula. */
function Portada({ estudiante }) {
  const navigate = useNavigate()
  const avisar = useAvisos()
  const [bajando, setBajando] = useState(false)
  const m = estudiante.matriculaActual
  const nombre = primerNombre(estudiante.nombres)

  let titulo, texto, accion
  if (m?.estado === 'MATRICULADO') {
    titulo = `${nombre} ya está ${matriculado(estudiante.genero)} para ${PERIODO}.`
    texto = `Sección ${m.seccionNombre} de ${m.gradoNombre}. Tu constancia de matrícula está lista para descargar.`
    accion = m.constanciaDisponible && (
      <Boton variante="claro" icono={Download} cargando={bajando} onClick={async () => {
        setBajando(true)
        try { await matriculasApi.constancia(m.matriculaId) } catch (e) { avisar(e.message, 'error') } finally { setBajando(false) }
      }}>Descargar constancia</Boton>
    )
  } else if (m?.estado === 'RESERVA_PENDIENTE') {
    titulo = 'Solo falta el pago.'
    texto = `Paga ${soles(m.monto)} con tu código para confirmar la matrícula de ${nombre}. La vacante está separada hasta el ${fechaHora(m.fechaExpiracion)}`
    accion = <Boton variante="claro" onClick={() => navigate('/matricula')}>Ver mi código de pago</Boton>
  } else {
    titulo = 'Su siguiente aventura comienza aquí.'
    texto = `Completa la matrícula de ${nombre} para el año ${PERIODO}. Son cuatro pasos y puedes hacerlos desde casa.`
    accion = <Boton variante="claro" onClick={() => navigate('/matricula')}>Iniciar matrícula</Boton>
  }

  return (
    <section className="relative overflow-hidden rounded-2xl bg-bosque-900 px-6 py-8 text-white sm:px-10 sm:py-10">
      <GraduationCap className="pointer-events-none absolute -right-6 -top-6 size-56 text-white/[0.06]" aria-hidden />
      <div className="relative flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-xl">
          <h2 className="font-display text-[2rem] leading-tight sm:text-[2.5rem]">{titulo}</h2>
          <p className="mt-3 text-[1.05rem] text-white/85">{texto}</p>
        </div>
        {accion}
      </div>
      {!m && <div className="relative mt-8 flex flex-wrap gap-x-6 gap-y-2 border-t border-white/15 pt-4 text-[0.92rem] text-white/75">
        <span className="flex items-center gap-2"><Clock className="size-4" aria-hidden /> Toma unos 10 minutos</span>
        <span className="flex items-center gap-2"><Lock className="size-4" aria-hidden /> Tus datos están protegidos</span>
      </div>}
    </section>
  )
}

/** CU-3: estado financiero del año anterior consultado en CUBICOL. */
function EstadoFinanciero({ estudianteId }) {
  const [estado, setEstado] = useState({ cargando: true })
  useEffect(() => {
    setEstado({ cargando: true })
    estudiantesApi.deudas(estudianteId).then((d) => setEstado({ d })).catch((error) => setEstado({ error }))
  }, [estudianteId])

  return (
    <Tarjeta titulo="Estado financiero">
      {estado.cargando && <Cargando texto="Consultando…" className="py-4" />}
      <ErrorApi error={estado.error} />
      {estado.d && (
        <>
          {estado.d.puedeContinuar
            ? <Insignia tono="bosque">Al día con tus pagos</Insignia>
            : <Insignia tono="ladrillo">Tienes pagos pendientes</Insignia>}
          <p className="mt-3 text-tenue">
            {estado.d.puedeContinuar
              ? `No tienes deudas pendientes del año ${estado.d.periodoConsultado}. Puedes continuar con la matrícula.`
              : `Para matricular, primero regulariza los pagos del año ${estado.d.periodoConsultado} en Tesorería.`}
          </p>
          <div className="mt-4 flex items-baseline justify-between border-t border-linea pt-4">
            <span className="text-tenue">Saldo pendiente</span>
            <span className="tabular text-2xl font-semibold">{soles(estado.d.totalPendiente)}</span>
          </div>
        </>
      )}
    </Tarjeta>
  )
}

export default function Inicio() {
  const { usuario } = useSesion()
  const { actual, cargando, error, lista } = useEstudiantes()

  if (cargando) return <Cargando />
  return (
    <>
      <Bienvenida nombre={usuario.nombre} />
      <ErrorApi error={error} className="mb-6" />
      {!error && lista.length === 0 && (
        <Vacio icono={ShieldCheck} titulo="Aún no tienes estudiantes vinculados">
          Si eres apoderado de un estudiante del colegio, comunícate con Secretaría para vincularlo a tu cuenta.
        </Vacio>
      )}
      {actual && (
        <div className="space-y-6">
          <SelectorEstudiante />
          <Portada estudiante={actual} />
          <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
            <div className="space-y-6">
              <Tarjeta titulo="Mi estudiante" accion={<span className="text-[0.92rem] text-sutil">{lista.length} {lista.length === 1 ? 'estudiante vinculado' : 'estudiantes vinculados'}</span>}>
                <FichaEstudiante estudiante={actual} />
              </Tarjeta>
              <Tarjeta titulo="Tu matrícula, paso a paso" accion={<span className="text-[0.92rem] text-sutil">{pasosCompletos(actual)} de 4 completados</span>}>
                <LineaPasos estudiante={actual} />
              </Tarjeta>
            </div>
            <div className="space-y-6">
              <EstadoFinanciero estudianteId={actual.id} />
              <section className="rounded-xl border border-salvia-borde bg-salvia p-5">
                <h2 className="flex items-center gap-2 font-semibold text-bosque-900">
                  <CheckCircle2 className="size-5" aria-hidden /> Ten en cuenta
                </h2>
                <p className="mt-2 text-tenue">
                  Al generar el código de pago, la vacante queda reservada por <strong className="text-tinta">48 horas</strong>.
                  Si no se paga en ese plazo, se libera para otra familia.
                </p>
                <Link to="/solicitudes" className="mt-3 inline-block font-semibold text-bosque-800 underline underline-offset-4">
                  ¿Tu caso es especial? Regístralo aquí
                </Link>
              </section>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
