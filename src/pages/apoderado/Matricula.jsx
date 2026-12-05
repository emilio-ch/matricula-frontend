import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle, ArrowLeft, Building2, CheckCircle2, Copy, CreditCard, Download, Landmark, Loader2, Mail, MessageSquareText, PartyPopper, RefreshCw, UserRound, XCircle,
} from 'lucide-react'
import { useEstudiantes } from '../../lib/EstudiantesContext'
import { estudiantesApi, matriculasApi, pagosApi, seccionesApi, solicitudesApi } from '../../api/servicios'
import {
  Aviso, Boton, Campo, Cargando, Encabezado, Entrada, ErrorApi, Modal, Tarjeta, Vacio, cx,
} from '../../components/ui'
import { LineaPasos, Medidor, SelectorEstudiante } from '../../components/estudiante'
import { useAvisos, useNotificacionPush } from '../../components/Avisos'
import { PERIODO, fecha, fechaHora, matriculado, nivel, primerNombre, soles } from '../../lib/formato'
import { PASOS } from '../../lib/progreso'

/* ------------------------------------------------------------------ */
/* Paso 1 · Verificación (CU-3 deudas, CU-7 MINEDU, RN-01, RN-06, RN-10) */
/* ------------------------------------------------------------------ */

function FilaVerificacion({ estado, titulo, children }) {
  const Icono = { cargando: Loader2, ok: CheckCircle2, bloqueo: XCircle, error: AlertCircle }[estado]
  return (
    <li className="flex gap-4 py-4">
      <Icono className={cx('mt-0.5 size-6 shrink-0',
        estado === 'cargando' && 'animate-spin text-sutil',
        estado === 'ok' && 'text-bosque-700',
        (estado === 'bloqueo' || estado === 'error') && 'text-ladrillo')} aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{titulo}</p>
        <div className="text-tenue">{children}</div>
      </div>
    </li>
  )
}

function PasoVerificacion({ estudiante, alContinuar }) {
  const [deudas, setDeudas] = useState({ cargando: true })
  const [minedu, setMinedu] = useState({ cargando: true })
  const [casoPendiente, setCasoPendiente] = useState(false)

  const verificar = useCallback(() => {
    setDeudas({ cargando: true })
    setMinedu({ cargando: true })
    // RN-10: un caso excepcional en revisión detiene el flujo regular
    solicitudesApi.listar('CASO_EXCEPCIONAL', { estado: 'PENDIENTE', size: 50 })
      .then(({ data }) => setCasoPendiente((data || []).some((s) => s.estudianteId === estudiante.id)))
      .catch(() => setCasoPendiente(false))
    estudiantesApi.deudas(estudiante.id).then((d) => setDeudas({ d })).catch((error) => setDeudas({ error }))
    estudiantesApi.minedu(estudiante.id).then((d) => setMinedu({ d })).catch((error) => setMinedu({ error }))
  }, [estudiante.id])

  useEffect(() => { verificar() }, [verificar])

  const requiereExcepcion = !casoPendiente && estudiante.condicion === 'NO_REGULAR' && !estudiante.excepcionAprobada
  const deudaOk = deudas.d?.puedeContinuar
  const mineduOk = minedu.d?.resultado === 'VALIDO'
  const listo = deudaOk && mineduOk && !requiereExcepcion && !casoPendiente
  const terminado = !deudas.cargando && !minedu.cargando

  return (
    <div>
      <h2 className="font-display text-3xl">Verifiquemos que todo esté en orden</h2>
      <p className="mt-2 text-tenue">Revisamos dos cosas antes de mostrarte las secciones. No tienes que hacer nada mientras tanto.</p>

      <ul className="mt-4 divide-y divide-linea">
        <FilaVerificacion
          titulo="Pagos del año anterior"
          estado={deudas.cargando ? 'cargando' : deudas.error ? 'error' : deudaOk ? 'ok' : 'bloqueo'}
        >
          {deudas.cargando && 'Consultando en CUBICOL…'}
          {deudas.error && deudas.error.message}
          {deudaOk && `No hay deudas pendientes del año ${deudas.d.periodoConsultado}.`}
          {deudas.d && !deudaOk && (
            <>
              <p>Hay pagos pendientes del año {deudas.d.periodoConsultado}. Regularízalos en Tesorería para poder continuar.</p>
              <ul className="mt-2 space-y-1">
                {deudas.d.deudas.filter((x) => x.estado === 'PENDIENTE').map((x, i) => (
                  <li key={i} className="flex justify-between gap-4 rounded-md bg-ladrillo-50 px-3 py-2 text-tinta">
                    <span>{x.concepto}</span><span className="tabular font-semibold">{soles(x.monto)}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 font-semibold text-tinta">Total pendiente: {soles(deudas.d.totalPendiente)}</p>
            </>
          )}
        </FilaVerificacion>

        <FilaVerificacion
          titulo="Datos oficiales ante el MINEDU"
          estado={minedu.cargando ? 'cargando' : minedu.error ? 'error' : mineduOk ? 'ok' : 'bloqueo'}
        >
          {minedu.cargando && 'Validando DNI, nombres y fecha de nacimiento…'}
          {minedu.error && minedu.error.message}
          {mineduOk && 'Los datos del estudiante coinciden con el registro del MINEDU.'}
          {minedu.d && !mineduOk && (
            <p>
              {minedu.d.observacion || 'Los datos no coinciden con el registro del MINEDU.'}{' '}
              Si algún dato fijo está mal, <Link to="/mis-datos" className="font-semibold text-bosque-800 underline">solicita la corrección</Link> o acércate a Secretaría.
            </p>
          )}
        </FilaVerificacion>
      </ul>

      {requiereExcepcion && (
        <Aviso tipo="info" titulo="Este estudiante necesita una aprobación previa" className="mt-2"
          accion={<Link to="/solicitudes?nueva=caso" className="font-semibold text-cielo underline">Registrar caso excepcional</Link>}>
          Por su situación académica, Secretaría debe aprobar la matrícula antes de elegir sección.
        </Aviso>
      )}

      {casoPendiente && (
        <Aviso tipo="info" titulo="Tu caso excepcional está en revisión" className="mt-2"
          accion={<Link to="/solicitudes" className="font-semibold text-cielo underline">Ver mis solicitudes</Link>}>
          Podrás continuar con la matrícula cuando Secretaría lo apruebe. Te avisaremos por notificación y correo.
        </Aviso>
      )}

      <div className="mt-6 flex flex-wrap gap-3">
        <Boton onClick={alContinuar} disabled={!listo}>Continuar</Boton>
        {terminado && !listo && <Boton variante="secundario" icono={RefreshCw} onClick={verificar}>Volver a verificar</Boton>}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Paso 2 · Datos del estudiante (CU-2, CU-4; RN-04)                    */
/* ------------------------------------------------------------------ */

function DatoFijo({ etiqueta, valor }) {
  return (
    <div className="bg-fondo px-4 py-3">
      <dt className="text-[0.88rem] text-sutil">{etiqueta}</dt>
      <dd className="font-semibold">{valor || '—'}</dd>
    </div>
  )
}

function PasoDatos({ estudiante, alGuardar, alVolver }) {
  const [form, setForm] = useState({ telefono: estudiante.telefono || '', correo: estudiante.correo || '', direccion: estudiante.direccion || '' })
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState(null)
  const cambiado = form.telefono !== (estudiante.telefono || '') || form.correo !== (estudiante.correo || '') || form.direccion !== (estudiante.direccion || '')

  async function continuar(e) {
    e.preventDefault()
    if (!cambiado) return alGuardar(estudiante)
    setGuardando(true)
    setError(null)
    try {
      const datos = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim() || null]))
      alGuardar(await estudiantesApi.actualizarContacto(estudiante.id, datos))
    } catch (err) {
      setError(err)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <form onSubmit={continuar} noValidate>
      <h2 className="font-display text-3xl">Revisa los datos de {primerNombre(estudiante.nombres)}</h2>
      <p className="mt-2 text-tenue">Ya tenemos esta información; solo confirma que esté correcta.</p>

      <h3 className="mt-6 font-semibold">Datos de identidad</h3>
      <dl className="mt-2 grid gap-px overflow-hidden rounded-lg border border-linea bg-linea sm:grid-cols-2">
        <DatoFijo etiqueta="Nombres" valor={estudiante.nombres} />
        <DatoFijo etiqueta="Apellidos" valor={estudiante.apellidos} />
        <DatoFijo etiqueta="DNI" valor={estudiante.dni} />
        <DatoFijo etiqueta="Fecha de nacimiento" valor={fecha(estudiante.fechaNacimiento)} />
        <DatoFijo etiqueta={`Grado para ${PERIODO}`} valor={estudiante.gradoDestino ? `${estudiante.gradoDestino.nombre} de ${nivel(estudiante.gradoDestino.nivel)}` : 'Por asignar'} />
        <DatoFijo etiqueta="Apoderado" valor={estudiante.apoderado ? `${estudiante.apoderado.nombres} ${estudiante.apoderado.apellidos}` : '—'} />
      </dl>
      <p className="mt-2 text-[0.92rem] text-sutil">
        ¿Hay un error en estos datos? Por seguridad no se editan aquí: <Link to="/mis-datos" className="font-semibold text-bosque-800 underline">solicita la corrección a Secretaría</Link>.
      </p>

      <h3 className="mt-7 font-semibold">Datos de contacto</h3>
      <p className="text-[0.92rem] text-sutil">Puedes cambiarlos cuando quieras. Los usaremos para avisarte sobre la matrícula.</p>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <Campo etiqueta="Teléfono celular">
          {(p) => <Entrada {...p} type="tel" inputMode="tel" autoComplete="tel" value={form.telefono} onChange={(e) => setForm({ ...form, telefono: e.target.value })} />}
        </Campo>
        <Campo etiqueta="Correo electrónico">
          {(p) => <Entrada {...p} type="email" autoComplete="email" value={form.correo} onChange={(e) => setForm({ ...form, correo: e.target.value })} />}
        </Campo>
        <Campo etiqueta="Dirección" className="sm:col-span-2">
          {(p) => <Entrada {...p} autoComplete="street-address" value={form.direccion} onChange={(e) => setForm({ ...form, direccion: e.target.value })} />}
        </Campo>
      </div>
      <ErrorApi error={error} className="mt-4" />

      <div className="mt-6 flex flex-wrap gap-3">
        <Boton type="submit" cargando={guardando}>{cambiado ? 'Guardar y continuar' : 'Los datos son correctos'}</Boton>
        <Boton variante="fantasma" icono={ArrowLeft} onClick={alVolver}>Atrás</Boton>
      </div>
    </form>
  )
}

/* ------------------------------------------------------------------ */
/* Paso 3 · Selección de sección (CU-6, CU-8, CU-9, CU-10; RN-02, RN-03) */
/* ------------------------------------------------------------------ */

// Oculta parte del correo y del teléfono en las notificaciones: l****@example.com, 987 *** 001
const aCorreo = (c) => (c && c.includes('@') ? `a ${c[0]}****${c.slice(c.indexOf('@'))}` : 'al correo registrado')
const alCelular = (t) => {
  const d = String(t || '').replace(/\D/g, '')
  return d.length >= 6 ? `al ${d.slice(0, 3)} *** ${d.slice(-3)}` : 'al celular registrado'
}

function PasoSeccion({ estudiante, alReservar, alVolver }) {
  const notificar = useNotificacionPush()
  const [estado, setEstado] = useState({ cargando: true })
  const [elegida, setElegida] = useState(null)
  const [confirmar, setConfirmar] = useState(false)
  const [reservando, setReservando] = useState(false)
  const [errorReserva, setErrorReserva] = useState(null)

  const [perdida, setPerdida] = useState(null)
  const enCurso = useRef(false)

  // silencioso = refresco automático en segundo plano: no muestra "Cargando" ni borra la lista si falla.
  const cargar = useCallback((silencioso = false) => {
    if (enCurso.current) return
    enCurso.current = true
    if (!silencioso) setEstado({ cargando: true })
    seccionesApi.listar({ estudianteId: estudiante.id })
      .then((lista) => {
        setEstado({ lista })
        // Si la sección elegida se quedó sin vacantes, se deselecciona y se avisa.
        setElegida((actual) => {
          if (!actual) return actual
          const nueva = lista.find((s) => s.id === actual.id)
          if (!nueva || !nueva.disponible || nueva.vacantes <= 0) {
            setPerdida(actual.nombre)
            return null
          }
          return nueva
        })
      })
      .catch((error) => { if (!silencioso) setEstado({ error }) })
      .finally(() => { enCurso.current = false })
  }, [estudiante.id])
  useEffect(() => { cargar() }, [cargar])

  // Actualización automática de vacantes: cada 15 s mientras la pestaña está visible
  // y al volver a ella. Se pausa mientras se confirma o se procesa la reserva.
  const pausado = confirmar || reservando
  useEffect(() => {
    if (pausado) return undefined
    const refrescar = () => { if (document.visibilityState === 'visible') cargar(true) }
    const t = setInterval(refrescar, 15_000)
    document.addEventListener('visibilitychange', refrescar)
    window.addEventListener('focus', refrescar)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', refrescar)
      window.removeEventListener('focus', refrescar)
    }
  }, [cargar, pausado])

  async function reservar() {
    setReservando(true)
    setErrorReserva(null)
    try {
      const m = await matriculasApi.reservar(estudiante.id, elegida.id, PERIODO)
      setConfirmar(false)
      alReservar(m)
      // RF6/RF10: el envío real por correo y SMS no está disponible; se muestra como notificación push
      const ap = estudiante.apoderado || {}
      const detalle = `código ${m.codigoPago} por ${soles(m.monto)}`
      notificar({
        icono: Mail, titulo: 'Código de pago enviado por correo',
        texto: `Enviamos el ${detalle} ${aCorreo(ap.correo)}.`, retraso: 600,
      })
      notificar({
        icono: MessageSquareText, titulo: 'Código de pago enviado por SMS',
        texto: `Enviamos el ${detalle} ${alCelular(ap.telefono)}.`, retraso: 1500,
      })
    } catch (e) {
      setErrorReserva(e)
      if (['AFORO_AGOTADO', 'SECCION_CERRADA'].includes(e.codigo)) cargar(true)
    } finally {
      setReservando(false)
    }
  }

  const monto = estudiante.gradoDestino?.montoMatricula

  return (
    <div>
      <h2 className="font-display text-3xl">Elige la sección</h2>
      <p className="mt-2 text-tenue">
        Secciones de {estudiante.gradoDestino?.nombre || 'su grado'} con vacantes en este momento. Las vacantes se actualizan solas a medida que otras familias reservan.
      </p>

      {perdida && (
        <div className="mt-4">
          <Aviso tipo="alerta" titulo={`La sección ${perdida} se quedó sin vacantes`}>
            Otra familia ocupó la última vacante. Elige otra sección de la lista.
          </Aviso>
        </div>
      )}

      <div className="mt-6">
        {estado.cargando && <Cargando texto="Buscando secciones disponibles…" />}
        <ErrorApi error={estado.error} accion={<Boton tam="sm" variante="secundario" icono={RefreshCw} onClick={() => cargar()}>Intentar de nuevo</Boton>} />
        {estado.lista?.length === 0 && (
          <Vacio icono={Building2} titulo="No hay secciones abiertas para este grado">
            Vuelve a revisar más tarde o comunícate con Secretaría.
          </Vacio>
        )}
        {estado.lista?.length > 0 && (
          <fieldset>
            <legend className="sr-only">Secciones disponibles</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              {estado.lista.map((s) => {
                const sinCupo = !s.disponible || s.vacantes <= 0
                const activa = elegida?.id === s.id
                return (
                  <label key={s.id}
                    className={cx('relative block rounded-xl border-2 p-5 transition-colors',
                      sinCupo ? 'cursor-not-allowed border-linea bg-fondo opacity-70'
                        : activa ? 'cursor-pointer border-bosque-700 bg-bosque-50' : 'cursor-pointer border-linea bg-white hover:border-bosque-200')}>
                    <input type="radio" name="seccion" className="sr-only" disabled={sinCupo} checked={activa} onChange={() => { setElegida(s); setPerdida(null) }} />
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-display text-[1.7rem] leading-none">Sección {s.nombre}</p>
                        <p className="mt-2 text-tenue">{[s.aula && `Aula ${s.aula}`, s.docenteResponsable].filter(Boolean).join(' · ') || s.gradoNombre}</p>
                      </div>
                      <span className={cx('flex size-6 shrink-0 items-center justify-center rounded-full border-2', activa ? 'border-bosque-700 bg-bosque-700' : 'border-[#b7c2bb]')} aria-hidden>
                        {activa && <span className="size-2 rounded-full bg-white" />}
                      </span>
                    </div>
                    <p className="mt-4 text-lg">
                      {sinCupo ? (
                        <>
                          <strong className="text-ladrillo">Sin vacantes por ahora</strong>
                          {s.reservadas > 0 && s.estado === 'ABIERTA' && (
                            <span className="block text-[0.92rem] text-tenue">Hay pagos por confirmar; si alguno no se completa, la vacante se libera.</span>
                          )}
                        </>
                      )
                        : <><strong className="tabular">{s.vacantes}</strong> {s.vacantes === 1 ? 'vacante disponible' : 'vacantes disponibles'}<span className="text-sutil"> de {s.aforoMaximo}</span></>}
                    </p>
                    <div className="mt-2"><Medidor aforo={s.aforoMaximo} ocupadas={s.ocupadas} reservadas={s.reservadas} compacto /></div>
                  </label>
                )
              })}
            </div>
          </fieldset>
        )}
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <Boton onClick={() => { setErrorReserva(null); setConfirmar(true) }} disabled={!elegida}>Reservar esta sección</Boton>
        <Boton variante="fantasma" icono={ArrowLeft} onClick={alVolver}>Atrás</Boton>
      </div>

      <Modal
        abierto={confirmar}
        alCerrar={() => !reservando && setConfirmar(false)}
        titulo="Confirma tu reserva"
        pie={<>
          <Boton variante="secundario" onClick={() => setConfirmar(false)} disabled={reservando}>Cancelar</Boton>
          <Boton onClick={reservar} cargando={reservando}>Reservar y generar código</Boton>
        </>}
      >
        {elegida && (
          <div className="space-y-4">
            <dl className="divide-y divide-linea rounded-lg border border-linea">
              {[
                ['Estudiante', `${estudiante.nombres} ${estudiante.apellidos}`],
                ['Sección', `${elegida.gradoNombre} · Sección ${elegida.nombre}`],
                monto && ['Monto de matrícula', soles(monto)],
              ].filter(Boolean).map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 px-4 py-3"><dt className="text-tenue">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>
              ))}
            </dl>
            <p>
              Separaremos la vacante por <strong>48 horas</strong> y te daremos un código para pagar en el banco.
              Si no se paga en ese plazo, la vacante se libera automáticamente.
            </p>
            <ErrorApi error={errorReserva} />
          </div>
        )}
      </Modal>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Paso 4 · Código de pago, espera de confirmación y constancia         */
/* ------------------------------------------------------------------ */

function useCuentaRegresiva(hasta) {
  const [ahora, setAhora] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setAhora(Date.now()), 30_000)
    return () => clearInterval(t)
  }, [])
  const ms = hasta ? new Date(hasta).getTime() - ahora : 0
  return { vencido: ms <= 0, horas: Math.max(0, Math.floor(ms / 3_600_000)), minutos: Math.max(0, Math.floor((ms % 3_600_000) / 60_000)) }
}

function Comprobante({ m }) {
  const avisar = useAvisos()
  const { vencido, horas, minutos } = useCuentaRegresiva(m.fechaExpiracion)

  async function copiar() {
    try {
      await navigator.clipboard.writeText(m.codigoPago)
      avisar('Código copiado')
    } catch {
      avisar('No se pudo copiar. Anota el código manualmente.', 'error')
    }
  }

  return (
    <div className="self-start overflow-hidden rounded-2xl border border-bosque-200 bg-white">
      <div className="bg-bosque-900 px-6 py-6 text-white sm:px-8">
        <p className="text-white/75">Código de pago</p>
        <p className="mt-1 break-all font-display text-[2.05rem] leading-tight tracking-wide tabular sm:text-5xl">{m.codigoPago || '—'}</p>
        <Boton variante="claro" tam="sm" icono={Copy} className="mt-4" onClick={copiar} disabled={!m.codigoPago}>Copiar código</Boton>
      </div>
      {/* línea perforada, como un voucher bancario */}
      <div className="border-t-2 border-dashed border-bosque-200" aria-hidden />
      <dl className="grid gap-px bg-linea sm:grid-cols-3">
        <div className="bg-white px-6 py-4"><dt className="text-tenue">Monto exacto</dt><dd className="tabular text-2xl font-semibold">{soles(m.monto)}</dd></div>
        <div className="bg-white px-6 py-4">
          <dt className="text-tenue">Tiempo para pagar</dt>
          <dd className={cx('tabular text-2xl font-semibold', !vencido && horas < 6 && 'text-ambar', vencido && 'text-ladrillo')}>
            {vencido ? 'Vencido' : `${horas} h ${minutos} min`}
          </dd>
        </div>
        <div className="bg-white px-6 py-4"><dt className="text-tenue">Paga hasta el</dt><dd className="font-semibold">{fechaHora(m.fechaExpiracion)}</dd></div>
      </dl>
    </div>
  )
}

function PasoPago({ estudiante, matricula, alCambiarEstado, alElegirOtra }) {
  const avisar = useAvisos()
  const [m, setM] = useState(matricula)
  const notificar = useNotificacionPush()
  // RF10: al confirmarse la matrícula se "envía" la constancia por correo y el enlace por SMS (simulado con push)
  const estadoPrevio = useRef(matricula?.estado)
  useEffect(() => {
    if (estadoPrevio.current === 'RESERVA_PENDIENTE' && m.estado === 'MATRICULADO') {
      const ap = estudiante.apoderado || {}
      notificar({
        icono: Mail, titulo: 'Constancia enviada por correo', retraso: 400,
        texto: `Enviamos la constancia de matrícula (PDF) de ${estudiante.nombres} ${aCorreo(ap.correo)}.`,
      })
      notificar({
        icono: MessageSquareText, titulo: 'Enlace de descarga enviado por SMS', retraso: 1300,
        texto: `Enviamos un enlace seguro para descargar la constancia ${alCelular(ap.telefono)}.`,
      })
    }
    estadoPrevio.current = m.estado
  }, [m.estado, estudiante, notificar])
  const [bajando, setBajando] = useState(false)
  const [revisando, setRevisando] = useState(false)
  const [pagoEnLinea, setPagoEnLinea] = useState(false)
  const [confirmarPago, setConfirmarPago] = useState(false)
  const [pagando, setPagando] = useState(false)
  const [errorPago, setErrorPago] = useState(null)
  const alCambiar = useRef(alCambiarEstado)
  alCambiar.current = alCambiarEstado

  useEffect(() => { setM(matricula) }, [matricula])

  // El botón "Pagar" solo aparece si el backend tiene el banco simulado activo (perfil dev)
  useEffect(() => {
    let vivo = true
    pagosApi.enLineaDisponible()
      .then((r) => vivo && setPagoEnLinea(!!r?.disponible))
      .catch(() => vivo && setPagoEnLinea(false))
    return () => { vivo = false }
  }, [])

  const consultar = useCallback(async () => {
    try {
      const nueva = await matriculasApi.obtener(m.matriculaId)
      setM((prev) => ({ ...prev, ...nueva, codigoPago: nueva.codigoPago || prev.codigoPago }))
      if (nueva.estado !== 'RESERVA_PENDIENTE') alCambiar.current()
      return nueva
    } catch { /* se reintenta en el siguiente ciclo */ }
  }, [m.matriculaId])

  // Mientras se espera el pago, consultamos cada 20 s si el banco ya lo confirmó (CU-16)
  useEffect(() => {
    if (m.estado !== 'RESERVA_PENDIENTE') return
    const t = setInterval(consultar, 20_000)
    return () => clearInterval(t)
  }, [m.estado, consultar])

  async function pagar() {
    setPagando(true)
    setErrorPago(null)
    try {
      // Si el backend tarda demasiado no dejamos la ventana bloqueada: se cierra y seguimos consultando
      const nueva = await Promise.race([
        pagosApi.pagarEnLinea(m.matriculaId),
        new Promise((resolver) => setTimeout(() => resolver(null), 20_000)),
      ])
      if (!nueva) {
        setConfirmarPago(false)
        avisar('El banco está tardando en responder. Seguiremos revisando y la página se actualizará sola.')
        return
      }
      setConfirmarPago(false)
      setM((prev) => ({ ...prev, ...nueva, codigoPago: nueva.codigoPago || prev.codigoPago }))
      if (nueva.estado === 'MATRICULADO') {
        avisar('Pago confirmado')
        alCambiar.current()
      } else {
        avisar('Pago enviado. Esperamos la confirmación del banco.')
      }
    } catch (e) {
      setErrorPago(e)
      avisar(e.message, 'error')
      // Si la reserva cambió mientras tanto (venció o ya estaba pagada), lo reflejamos en la página
      if (['MATRICULA_YA_CONFIRMADA', 'RESERVA_NO_VIGENTE'].includes(e.codigo)) {
        setConfirmarPago(false)
        await consultar()
      }
    } finally {
      setPagando(false)
    }
  }

  async function constancia() {
    setBajando(true)
    try { await matriculasApi.constancia(m.matriculaId) } catch (e) { avisar(e.message, 'error') } finally { setBajando(false) }
  }

  if (m.estado === 'MATRICULADO') {
    return (
      <div className="aparecer text-center sm:py-6">
        <PartyPopper className="mx-auto size-12 text-bosque-700" aria-hidden />
        <h2 className="mt-4 font-display text-4xl">¡Matrícula confirmada!</h2>
        <p className="mx-auto mt-3 max-w-lg text-lg text-tenue">
          {estudiante.nombres} está {matriculado(estudiante.genero)} en {m.gradoNombre}, sección {m.seccionNombre}, para el año {m.periodoAcademico}.
          Te enviamos la confirmación a tu correo.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Boton icono={Download} onClick={constancia} cargando={bajando} disabled={!m.constanciaDisponible}>Descargar constancia (PDF)</Boton>
          <Link to="/" className="inline-flex min-h-12 items-center rounded-lg px-5 font-semibold text-bosque-800 hover:bg-bosque-100">Volver al inicio</Link>
        </div>
      </div>
    )
  }

  if (m.estado === 'EXPIRADA') {
    return (
      <div>
        <Aviso tipo="alerta" titulo="La reserva venció sin pago">
          Pasaron las 48 horas y la vacante se liberó. Si ya pagaste, Tesorería revisará tu caso y se comunicará contigo.
          Si aún no pagas, puedes elegir una sección otra vez.
        </Aviso>
        <Boton className="mt-5" onClick={alElegirOtra}>Elegir sección de nuevo</Boton>
      </div>
    )
  }

  return (
    <div>
      <h2 className="font-display text-3xl">Vacante reservada en la sección {m.seccionNombre}</h2>
      <p className="mt-2 text-tenue">Paga con este código para confirmar la matrícula de {primerNombre(estudiante.nombres)}.</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_17rem]">
        <Comprobante m={m} />
        <div className="space-y-4">
          {pagoEnLinea && (
            <div className="rounded-xl border border-bosque-200 bg-white p-5">
              <h3 className="flex items-center gap-2 font-semibold text-bosque-900"><CreditCard className="size-5" aria-hidden /> Pagar en línea</h3>
              <p className="mt-1.5 text-[0.95rem] text-tenue">Paga ahora desde aquí y la matrícula se confirma al instante.</p>
              <Boton className="mt-4 w-full" icono={CreditCard} onClick={() => { setErrorPago(null); setConfirmarPago(true) }}>
                Pagar {soles(m.monto)}
              </Boton>
            </div>
          )}
          <div className="rounded-xl border border-salvia-borde bg-salvia p-5">
            <h3 className="flex items-center gap-2 font-semibold text-bosque-900"><Landmark className="size-5" aria-hidden /> {pagoEnLinea ? 'O paga en el banco' : 'Cómo pagar'}</h3>
            <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-tenue">
              <li>En el banco, agente o app, elige pagar servicios del colegio.</li>
              <li>Ingresa el código de pago.</li>
              <li>Paga el monto exacto: <span className="whitespace-nowrap">{soles(m.monto)}</span>.</li>
            </ol>
          </div>
          <p className="flex gap-2 text-[0.95rem] text-tenue">
            <Loader2 className="mt-1 size-4 shrink-0 animate-spin text-bosque-700" aria-hidden />
            El banco nos avisa solo. Cuando el pago se confirme, esta página se actualizará y podrás descargar tu constancia.
          </p>
          <Boton variante="secundario" tam="sm" icono={RefreshCw} cargando={revisando}
            onClick={async () => { setRevisando(true); await consultar(); setRevisando(false) }}>
            Ya pagué, revisar ahora
          </Boton>
        </div>
      </div>

      <Modal
        abierto={confirmarPago}
        alCerrar={() => setConfirmarPago(false)}
        titulo="Confirma el pago"
        pie={<>
          <Boton variante="secundario" onClick={() => setConfirmarPago(false)} disabled={pagando}>Cancelar</Boton>
          <Boton icono={CreditCard} onClick={pagar} cargando={pagando}>Pagar {soles(m.monto)}</Boton>
        </>}
      >
        <div className="space-y-4">
          <dl className="divide-y divide-linea rounded-lg border border-linea">
            {[
              ['Estudiante', `${estudiante.nombres} ${estudiante.apellidos}`],
              ['Sección', `${m.gradoNombre} · Sección ${m.seccionNombre}`],
              ['Código de pago', m.codigoPago],
              ['Monto', soles(m.monto)],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 px-4 py-3"><dt className="text-tenue">{k}</dt><dd className="break-all text-right font-semibold">{v}</dd></div>
            ))}
          </dl>
          <Aviso tipo="info">Entorno de prueba: el cobro es simulado y no se carga dinero real.</Aviso>
          <ErrorApi error={errorPago} titulo="No se pudo completar el pago" />
        </div>
      </Modal>
    </div>
  )
}

/* ------------------------------------------------------------------ */

function pasoInicial(est) {
  const e = est?.matriculaActual?.estado
  return e === 'RESERVA_PENDIENTE' || e === 'MATRICULADO' ? 3 : 0
}

export default function Matricula() {
  const { actual, cargando, error, actualizar, lista } = useEstudiantes()
  const [paso, setPaso] = useState(() => pasoInicial(actual))
  const [matricula, setMatricula] = useState(actual?.matriculaActual || null)
  const [vencidaPrevia, setVencidaPrevia] = useState(false)

  // Al cambiar de estudiante se retoma donde corresponde
  useEffect(() => {
    setPaso(pasoInicial(actual))
    setMatricula(actual?.matriculaActual || null)
    setVencidaPrevia(false)
    if (actual && !actual.matriculaActual) {
      matriculasApi.porEstudiante(actual.id)
        .then((l) => setVencidaPrevia(l?.[0]?.estado === 'EXPIRADA' && l[0].periodoAcademico === PERIODO))
        .catch(() => {})
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actual?.id])

  const refrescar = useCallback(async () => {
    try {
      const e = await estudiantesApi.obtener(actual.id)
      actualizar(e)
      if (e.matriculaActual) {
        setMatricula((prev) => ({ ...prev, ...e.matriculaActual, codigoPago: e.matriculaActual.codigoPago || prev?.codigoPago }))
      }
    } catch { /* se mantiene lo que hay */ }
  }, [actual?.id, actualizar])

  if (cargando) return <Cargando />
  if (error) return <ErrorApi error={error} />
  if (!actual) return <Vacio icono={UserRound} titulo="No hay estudiantes vinculados">Comunícate con Secretaría para vincular a tu estudiante.</Vacio>

  const ir = (n) => { setPaso(n); window.scrollTo({ top: 0, behavior: 'smooth' }) }

  return (
    <>
      <Encabezado
        contexto={`Matrícula ${PERIODO}`}
        titulo={`Matrícula de ${primerNombre(actual.nombres)}`}
        bajada={PASOS[paso].detalle}
        accion={lista.length > 1 && <SelectorEstudiante />}
      />
      {vencidaPrevia && paso === 0 && (
        <Aviso tipo="alerta" className="mb-6" titulo="Tu reserva anterior venció">
          Puedes volver a empezar: verificaremos los datos y elegirás una sección con vacantes.
        </Aviso>
      )}
      <Tarjeta className="mb-6"><LineaPasos estudiante={{ ...actual, matriculaActual: matricula }} actual={paso} /></Tarjeta>
      <Tarjeta cuerpo="p-5 sm:p-8">
        <div key={paso} className="aparecer">
          {paso === 0 && <PasoVerificacion estudiante={actual} alContinuar={() => ir(1)} />}
          {paso === 1 && <PasoDatos estudiante={actual} alVolver={() => ir(0)} alGuardar={(e) => { actualizar(e); ir(2) }} />}
          {paso === 2 && (
            <PasoSeccion estudiante={actual} alVolver={() => ir(1)}
              alReservar={(m) => { setMatricula(m); ir(3); refrescar() }} />
          )}
          {paso === 3 && !matricula && <PasoVerificacion estudiante={actual} alContinuar={() => ir(1)} />}
          {paso === 3 && matricula && (
            <PasoPago estudiante={actual} matricula={matricula} alCambiarEstado={refrescar}
              alElegirOtra={() => { setMatricula(null); ir(0) }} />
          )}
        </div>
      </Tarjeta>
    </>
  )
}
