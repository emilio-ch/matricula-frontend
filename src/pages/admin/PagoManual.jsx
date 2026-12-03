import { useEffect, useState } from 'react'
import { CheckCircle2, Receipt } from 'lucide-react'
import { matriculasApi, pagosApi } from '../../api/servicios'
import {
  Aviso, Boton, Campo, Cargando, Encabezado, Entrada, ErrorApi, Insignia, Modal, Tarjeta, cx,
} from '../../components/ui'
import { BuscadorEstudiante } from '../../components/BuscadorEstudiante'
import { SelectorArchivos } from '../../components/solicitudes'
import { ESTADO_MATRICULA, RESULTADO_PAGO, fechaHora, limaAIso, soles } from '../../lib/formato'

const BANCOS = ['BCP', 'BBVA', 'Interbank', 'Scotiabank', 'Banco de la Nación', 'Caja Arequipa']

function ahoraLima() {
  const d = new Date(Date.now() - 5 * 3_600_000)
  return d.toISOString().slice(0, 16)
}

function FormPago({ matricula, alRegistrar }) {
  const vacio = { entidadFinanciera: '', numeroOperacion: '', monto: matricula.monto || '', fechaPago: ahoraLima(), referenciaComprobante: '' }
  const [f, setF] = useState(vacio)
  const [comprobante, setComprobante] = useState([])
  const [errores, setErrores] = useState({})
  const [confirmar, setConfirmar] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState(null)

  function revisar(e) {
    e.preventDefault()
    const err = {}
    if (!f.entidadFinanciera.trim()) err.entidadFinanciera = 'Indica el banco o la entidad.'
    if (!f.numeroOperacion.trim()) err.numeroOperacion = 'Copia el número de operación del voucher.'
    if (!(Number(f.monto) > 0)) err.monto = 'Escribe el monto pagado.'
    if (!f.fechaPago) err.fechaPago = 'Indica la fecha y hora del pago.'
    setErrores(err)
    if (!Object.keys(err).length) { setError(null); setConfirmar(true) }
  }

  async function registrar() {
    setEnviando(true)
    setError(null)
    try {
      const r = await pagosApi.manual({
        matriculaId: matricula.matriculaId,
        entidadFinanciera: f.entidadFinanciera.trim(),
        numeroOperacion: f.numeroOperacion.trim(),
        monto: Number(f.monto).toFixed(2),
        fechaPago: limaAIso(f.fechaPago),
        referenciaComprobante: f.referenciaComprobante.trim() || null,
      }, comprobante[0])
      setConfirmar(false)
      alRegistrar(r)
    } catch (x) {
      setError(x)
    } finally {
      setEnviando(false)
    }
  }

  const montoDistinto = matricula.monto && Number(f.monto) !== Number(matricula.monto)

  return (
    <form onSubmit={revisar} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo etiqueta="Banco o entidad" error={errores.entidadFinanciera}>
          {(p) => (
            <>
              <Entrada {...p} list="bancos" maxLength={100} value={f.entidadFinanciera} onChange={(e) => setF({ ...f, entidadFinanciera: e.target.value })} />
              <datalist id="bancos">{BANCOS.map((b) => <option key={b} value={b} />)}</datalist>
            </>
          )}
        </Campo>
        <Campo etiqueta="Número de operación" error={errores.numeroOperacion}>
          {(p) => <Entrada {...p} maxLength={100} value={f.numeroOperacion} onChange={(e) => setF({ ...f, numeroOperacion: e.target.value })} />}
        </Campo>
        <Campo etiqueta="Monto pagado (S/)" error={errores.monto}
          ayuda={montoDistinto ? `El código es por ${soles(matricula.monto)}. Un monto distinto no confirmará la matrícula.` : undefined}>
          {(p) => <Entrada {...p} type="number" min="0.01" step="0.01" inputMode="decimal" value={f.monto} onChange={(e) => setF({ ...f, monto: e.target.value })} />}
        </Campo>
        <Campo etiqueta="Fecha y hora del pago" error={errores.fechaPago} ayuda="Hora de Lima, según el voucher.">
          {(p) => <Entrada {...p} type="datetime-local" value={f.fechaPago} onChange={(e) => setF({ ...f, fechaPago: e.target.value })} />}
        </Campo>
        <Campo etiqueta="Referencia del comprobante" opcional className="sm:col-span-2">
          {(p) => <Entrada {...p} maxLength={150} value={f.referenciaComprobante} onChange={(e) => setF({ ...f, referenciaComprobante: e.target.value })} />}
        </Campo>
      </div>
      <SelectorArchivos archivos={comprobante} setArchivos={setComprobante} max={1}
        titulo="Foto o PDF del voucher (opcional)"
        ayuda="Adjunta la imagen o el PDF del comprobante que entregó el apoderado. PDF, PNG o JPG, hasta 5 MB." />
      <Boton type="submit" icono={Receipt}>Registrar pago</Boton>

      <Modal abierto={confirmar} alCerrar={() => !enviando && setConfirmar(false)} titulo="Confirma el registro del pago"
        pie={<>
          <Boton variante="secundario" onClick={() => setConfirmar(false)} disabled={enviando}>Revisar datos</Boton>
          <Boton onClick={registrar} cargando={enviando}>Confirmar y registrar</Boton>
        </>}>
        <dl className="divide-y divide-linea rounded-lg border border-linea">
          {[
            ['Estudiante', matricula.estudianteNombre],
            ['Código de pago', matricula.codigoPago],
            ['Entidad', f.entidadFinanciera],
            ['N.º de operación', f.numeroOperacion],
            ['Monto', soles(f.monto)],
            ['Fecha del pago', f.fechaPago.replace('T', ' ')],
            ['Comprobante', comprobante[0]?.name || 'Sin archivo adjunto'],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 px-4 py-2.5"><dt className="text-tenue">{k}</dt><dd className="min-w-0 truncate text-right font-semibold">{v}</dd></div>
          ))}
        </dl>
        <p className="mt-4">Este registro queda en la auditoría a tu nombre y no se puede deshacer.</p>
        <ErrorApi error={error} className="mt-4" />
      </Modal>
    </form>
  )
}

/** CU-17: registro manual de pagos ante fallas de comunicación con el banco. */
export default function PagoManual() {
  const [estudiante, setEstudiante] = useState(null)
  const [matriculas, setMatriculas] = useState({})
  const [elegida, setElegida] = useState(null)
  const [resultado, setResultado] = useState(null)

  useEffect(() => {
    if (!estudiante) return
    setMatriculas({ cargando: true })
    setElegida(null)
    setResultado(null)
    matriculasApi.porEstudiante(estudiante.id)
      .then((lista) => {
        setMatriculas({ lista })
        const pendiente = lista.find((m) => m.estado === 'RESERVA_PENDIENTE')
        if (pendiente) setElegida(pendiente)
      })
      .catch((error) => setMatriculas({ error }))
  }, [estudiante])

  return (
    <>
      <Encabezado titulo="Pago manual" bajada="Úsalo solo cuando el banco no envió la confirmación automática. Ten a la mano el voucher del apoderado." />
      <div className="space-y-6">
        <Tarjeta titulo="1. Busca al estudiante">
          <BuscadorEstudiante alElegir={setEstudiante} elegidoId={estudiante?.id} />
        </Tarjeta>

        {estudiante && (
          <Tarjeta titulo={`2. Elige la reserva de ${estudiante.nombres} ${estudiante.apellidos}`}>
            {matriculas.cargando && <Cargando />}
            <ErrorApi error={matriculas.error} />
            {matriculas.lista?.length === 0 && <p className="text-tenue">Este estudiante no tiene reservas ni matrículas.</p>}
            {matriculas.lista?.length > 0 && (
              <ul className="space-y-2">
                {matriculas.lista.map((m) => {
                  const e = ESTADO_MATRICULA[m.estado]
                  const elegible = m.estado !== 'MATRICULADO' && m.codigoPago
                  return (
                    <li key={m.matriculaId}>
                      <label className={cx('flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border-2 px-4 py-3',
                        !elegible ? 'border-linea opacity-70' : elegida?.matriculaId === m.matriculaId ? 'cursor-pointer border-bosque-700 bg-bosque-50' : 'cursor-pointer border-linea hover:border-bosque-200')}>
                        <input type="radio" name="matricula" className="size-5 accent-bosque-700" disabled={!elegible}
                          checked={elegida?.matriculaId === m.matriculaId} onChange={() => { setElegida(m); setResultado(null) }} />
                        <span className="flex-1">
                          <strong>{m.gradoNombre} · {m.seccionNombre}</strong>
                          <span className="block text-[0.9rem] text-sutil">Código {m.codigoPago || '—'} · vence {fechaHora(m.fechaExpiracion)}</span>
                        </span>
                        <span className="tabular font-semibold">{soles(m.monto)}</span>
                        <Insignia tono={e.tono}>{e.texto}</Insignia>
                      </label>
                    </li>
                  )
                })}
              </ul>
            )}
            {elegida?.estado === 'EXPIRADA' && (
              <Aviso tipo="alerta" className="mt-4">
                Esta reserva ya venció. El pago se registrará como tardío y no confirmará la matrícula automáticamente: habrá que reubicar al estudiante o devolver el dinero.
              </Aviso>
            )}
          </Tarjeta>
        )}

        {elegida && !resultado && (
          <Tarjeta titulo="3. Datos del voucher">
            <FormPago key={elegida.matriculaId} matricula={elegida} alRegistrar={setResultado} />
          </Tarjeta>
        )}

        {resultado && (
          <Aviso tipo={resultado.resultado === 'CONFIRMADO' ? 'exito' : 'alerta'} titulo={resultado.resultado === 'CONFIRMADO' ? 'Pago registrado' : 'Pago registrado con observación'}
            accion={<Boton variante="secundario" tam="sm" icono={CheckCircle2} onClick={() => { setEstudiante(null); setElegida(null); setResultado(null) }}>Registrar otro pago</Boton>}>
            {RESULTADO_PAGO[resultado.resultado] || resultado.resultado}
          </Aviso>
        )}
      </div>
    </>
  )
}
