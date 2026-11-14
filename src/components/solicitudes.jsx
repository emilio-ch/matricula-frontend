import { useRef, useState } from 'react'
import { FileText, Paperclip, Trash2 } from 'lucide-react'
import { solicitudesApi } from '../api/servicios'
import { AreaTexto, Boton, Campo, Entrada, ErrorApi, Selector, cx } from './ui'
import { CAMPOS_FIJOS, GENERO, MOTIVO_EXCEPCION, fecha, genero } from '../lib/formato'

const MAX_ARCHIVOS = 5
const MAX_MB = 5
const TIPOS = ['application/pdf', 'image/png', 'image/jpeg']

/** Sustento documentario: PDF, PNG o JPG, hasta 5 archivos de 5 MB. */
export function SelectorArchivos({
  archivos, setArchivos, error, max = MAX_ARCHIVOS, titulo = 'Documentos de sustento',
  ayuda = `Por ejemplo: DNI, partida de nacimiento o constancia médica. PDF o foto, hasta ${MAX_MB} MB cada uno.`,
}) {
  const input = useRef(null)
  const [aviso, setAviso] = useState(null)

  function agregar(e) {
    const nuevos = [...e.target.files]
    e.target.value = ''
    const rechazados = nuevos.filter((f) => !TIPOS.includes(f.type) || f.size > MAX_MB * 1024 * 1024)
    const validos = nuevos.filter((f) => !rechazados.includes(f))
    const total = (max === 1 ? validos.slice(0, 1) : [...archivos, ...validos]).slice(0, max)
    setArchivos(total)
    if (rechazados.length) setAviso(`No se agregaron ${rechazados.length} archivo(s): deben ser PDF, PNG o JPG de hasta ${MAX_MB} MB.`)
    else if (max > 1 && archivos.length + validos.length > max) setAviso(`Puedes adjuntar hasta ${max} archivos.`)
    else setAviso(null)
  }

  return (
    <div>
      <p className="mb-1.5 font-semibold">{titulo}</p>
      <p className="mb-3 text-[0.92rem] text-sutil">{ayuda}</p>
      {archivos.length > 0 && (
        <ul className="mb-3 space-y-2">
          {archivos.map((f, i) => (
            <li key={i} className="flex items-center gap-3 rounded-lg border border-linea bg-fondo px-3 py-2">
              <FileText className="size-5 shrink-0 text-bosque-700" aria-hidden />
              <span className="min-w-0 flex-1 truncate">{f.name}</span>
              <span className="text-[0.85rem] text-sutil">{f.size < 102_400 ? `${Math.max(1, Math.round(f.size / 1024))} KB` : `${(f.size / 1024 / 1024).toFixed(1)} MB`}</span>
              <button type="button" className="rounded p-1.5 text-tenue hover:bg-white" aria-label={`Quitar ${f.name}`}
                onClick={() => setArchivos(archivos.filter((_, j) => j !== i))}>
                <Trash2 className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <input ref={input} type="file" multiple={max > 1} accept=".pdf,.png,.jpg,.jpeg" className="sr-only" onChange={agregar} tabIndex={-1} />
      <Boton variante="secundario" tam="sm" icono={Paperclip} onClick={() => input.current.click()} disabled={max > 1 && archivos.length >= max}>
        {max === 1 && archivos.length ? 'Cambiar archivo' : 'Adjuntar archivo'}
      </Boton>
      {(aviso || error) && <p className={cx('mt-2 text-[0.92rem]', 'text-ladrillo')}>{error || aviso}</p>}
    </div>
  )
}

/** CU-5: solicitud de cambio de datos fijos, sujeta a aprobación de Secretaría (RN-04). */
export function FormCambioDatos({ estudiante, alEnviar, alCancelar }) {
  const [marcados, setMarcados] = useState({})
  const [valores, setValores] = useState({})
  const [justificacion, setJustificacion] = useState('')
  const [archivos, setArchivos] = useState([])
  const [errores, setErrores] = useState({})
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState(null)

  async function enviar(e) {
    e.preventDefault()
    const campos = Object.fromEntries(Object.keys(marcados).filter((k) => marcados[k]).map((k) => [k, (valores[k] || '').trim()]))
    const err = {}
    if (!Object.keys(campos).length) err.campos = 'Marca al menos un dato que quieras corregir.'
    Object.entries(campos).forEach(([k, v]) => { if (!v) err[k] = 'Escribe el valor correcto.' })
    if (campos.dni && !/^\d{8}$/.test(campos.dni)) err.dni = 'El DNI debe tener 8 dígitos.'
    if (!justificacion.trim()) err.justificacion = 'Cuéntanos brevemente por qué hay que corregirlo.'
    if (!archivos.length) err.archivos = 'Adjunta al menos un documento que respalde el cambio.'
    setErrores(err)
    if (Object.keys(err).length) return
    setEnviando(true)
    setError(null)
    try {
      const s = await solicitudesApi.crearCambioDatos({ estudianteId: estudiante.id, justificacion: justificacion.trim(), campos }, archivos)
      alEnviar(s)
    } catch (x) {
      setError(x)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form onSubmit={enviar} noValidate className="space-y-5">
      <fieldset>
        <legend className="mb-1.5 font-semibold">¿Qué dato necesitas corregir?</legend>
        {errores.campos && <p className="mb-2 text-[0.92rem] text-ladrillo">{errores.campos}</p>}
        <div className="space-y-3">
          {Object.entries(CAMPOS_FIJOS).map(([k, etiqueta]) => (
            <div key={k} className={cx('rounded-lg border p-3', marcados[k] ? 'border-bosque-200 bg-bosque-50' : 'border-linea')}>
              <label className="flex min-h-8 cursor-pointer items-center gap-3">
                <input type="checkbox" className="size-5 accent-bosque-700" checked={Boolean(marcados[k])}
                  onChange={(e) => setMarcados({ ...marcados, [k]: e.target.checked })} />
                <span className="font-medium">{etiqueta}</span>
                <span className="ml-auto truncate text-[0.92rem] text-sutil">
                  Actual: {k === 'fechaNacimiento' ? fecha(estudiante[k]) : k === 'genero' ? genero(estudiante[k]) : estudiante[k] || '—'}
                </span>
              </label>
              {marcados[k] && (
                <Campo etiqueta={`${etiqueta} correcto`} error={errores[k]} className="mt-3">
                  {(p) => k === 'genero' ? (
                    <Selector {...p} value={valores[k] || ''} onChange={(e) => setValores({ ...valores, [k]: e.target.value })}>
                      <option value="">Selecciona</option>
                      {Object.entries(GENERO).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                    </Selector>
                  ) : (
                    <Entrada {...p} type={k === 'fechaNacimiento' ? 'date' : 'text'} inputMode={k === 'dni' ? 'numeric' : undefined}
                      maxLength={k === 'dni' ? 8 : 100} value={valores[k] || ''} onChange={(e) => setValores({ ...valores, [k]: e.target.value })} />
                  )}
                </Campo>
              )}
            </div>
          ))}
        </div>
      </fieldset>
      <Campo etiqueta="Motivo de la corrección" error={errores.justificacion}>
        {(p) => <AreaTexto {...p} maxLength={2000} value={justificacion} onChange={(e) => setJustificacion(e.target.value)}
          placeholder="Ej.: El segundo apellido está mal escrito; adjunto el DNI." />}
      </Campo>
      <SelectorArchivos archivos={archivos} setArchivos={setArchivos} error={errores.archivos} />
      <ErrorApi error={error} />
      <div className="flex flex-wrap gap-3">
        <Boton type="submit" cargando={enviando}>Enviar solicitud</Boton>
        {alCancelar && <Boton variante="fantasma" onClick={alCancelar}>Cancelar</Boton>}
      </div>
    </form>
  )
}

/** CU-26: solicitud de atención de un caso excepcional (RN-10). */
export function FormCasoExcepcional({ estudiante, alEnviar, alCancelar }) {
  const [motivo, setMotivo] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [archivos, setArchivos] = useState([])
  const [errores, setErrores] = useState({})
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState(null)

  async function enviar(e) {
    e.preventDefault()
    const err = {}
    if (!motivo) err.motivo = 'Elige el motivo que mejor describe tu caso.'
    if (!descripcion.trim()) err.descripcion = 'Describe tu situación para que Secretaría pueda evaluarla.'
    if (!archivos.length) err.archivos = 'Adjunta al menos un documento de sustento.'
    setErrores(err)
    if (Object.keys(err).length) return
    setEnviando(true)
    setError(null)
    try {
      alEnviar(await solicitudesApi.crearCaso({ estudianteId: estudiante.id, motivo, descripcion: descripcion.trim() }, archivos))
    } catch (x) {
      setError(x)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form onSubmit={enviar} noValidate className="space-y-5">
      <Campo etiqueta="Motivo" error={errores.motivo}>
        {(p) => (
          <Selector {...p} value={motivo} onChange={(e) => setMotivo(e.target.value)}>
            <option value="">Selecciona un motivo</option>
            {Object.entries(MOTIVO_EXCEPCION).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </Selector>
        )}
      </Campo>
      <Campo etiqueta="Describe tu caso" error={errores.descripcion}>
        {(p) => <AreaTexto {...p} maxLength={2000} value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />}
      </Campo>
      <SelectorArchivos archivos={archivos} setArchivos={setArchivos} error={errores.archivos} />
      <p className="rounded-lg bg-fondo px-4 py-3 text-[0.95rem] text-tenue">
        Mientras Secretaría revisa tu caso, la matrícula de este estudiante queda en pausa. Te avisaremos cuando haya una respuesta.
      </p>
      <ErrorApi error={error} />
      <div className="flex flex-wrap gap-3">
        <Boton type="submit" cargando={enviando}>Enviar caso</Boton>
        {alCancelar && <Boton variante="fantasma" onClick={alCancelar}>Cancelar</Boton>}
      </div>
    </form>
  )
}
