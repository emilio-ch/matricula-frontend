import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PencilLine, Save, UserRound } from 'lucide-react'
import { useEstudiantes } from '../../lib/EstudiantesContext'
import { estudiantesApi } from '../../api/servicios'
import { Aviso, Boton, Campo, Cargando, Encabezado, Entrada, ErrorApi, Modal, Tarjeta, Vacio } from '../../components/ui'
import { SelectorEstudiante } from '../../components/estudiante'
import { FormCambioDatos } from '../../components/solicitudes'
import { useAvisos } from '../../components/Avisos'
import { fecha, genero, nivel } from '../../lib/formato'

function Datos({ filas }) {
  return (
    <dl className="grid gap-px overflow-hidden rounded-lg border border-linea bg-linea sm:grid-cols-2">
      {filas.map(([k, v]) => (
        <div key={k} className="bg-fondo px-4 py-3">
          <dt className="text-[0.88rem] text-sutil">{k}</dt>
          <dd className="font-semibold">{v || '—'}</dd>
        </div>
      ))}
    </dl>
  )
}

/** CU-2, CU-4 y CU-5. */
export default function MisDatos() {
  const { actual: e, cargando, error, actualizar } = useEstudiantes()
  const avisar = useAvisos()
  const navigate = useNavigate()
  const [form, setForm] = useState({ telefono: '', correo: '', direccion: '' })
  const [errCampos, setErrCampos] = useState({})
  const [guardando, setGuardando] = useState(false)
  const [errGuardar, setErrGuardar] = useState(null)
  const [solicitar, setSolicitar] = useState(false)

  useEffect(() => {
    if (e) setForm({ telefono: e.telefono || '', correo: e.correo || '', direccion: e.direccion || '' })
  }, [e])

  if (cargando) return <Cargando />
  if (error) return <ErrorApi error={error} />
  if (!e) return <Vacio icono={UserRound} titulo="No hay estudiantes vinculados" />

  async function guardar(ev) {
    ev.preventDefault()
    const err = {}
    if (form.telefono && !/^[0-9+\- ]{6,20}$/.test(form.telefono)) err.telefono = 'Usa solo números, espacios o guiones (6 a 20 caracteres).'
    if (form.correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.correo)) err.correo = 'Revisa el correo; parece incompleto.'
    setErrCampos(err)
    if (Object.keys(err).length) return
    setGuardando(true)
    setErrGuardar(null)
    try {
      const datos = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim() || null]))
      actualizar(await estudiantesApi.actualizarContacto(e.id, datos))
      avisar('Datos de contacto guardados')
    } catch (x) {
      setErrGuardar(x)
    } finally {
      setGuardando(false)
    }
  }

  const ap = e.apoderado
  return (
    <>
      <Encabezado titulo="Tus datos, siempre al día" bajada="Actualiza tu contacto cuando lo necesites. Los datos de identidad se corrigen con aprobación de Secretaría." accion={<SelectorEstudiante />} />
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          <Tarjeta titulo="Datos del estudiante" accion={<Boton tam="sm" variante="secundario" icono={PencilLine} onClick={() => setSolicitar(true)}>Solicitar corrección</Boton>}>
            <Datos filas={[
              ['Nombres', e.nombres], ['Apellidos', e.apellidos], ['DNI', e.dni],
              ['Fecha de nacimiento', fecha(e.fechaNacimiento)], ['Género', genero(e.genero)],
              ['Grado', e.gradoDestino ? `${e.gradoDestino.nombre} de ${nivel(e.gradoDestino.nivel)}` : 'Por asignar'],
            ]} />
          </Tarjeta>

          <Tarjeta titulo="Datos del apoderado">
            <Datos filas={[['Nombre', ap && `${ap.nombres} ${ap.apellidos}`], ['DNI', ap?.dni]]} />
            <form onSubmit={guardar} noValidate className="mt-6">
              <h3 className="font-semibold">Contacto</h3>
              <p className="text-[0.92rem] text-sutil">Lo usamos para enviarte avisos de la matrícula.</p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <Campo etiqueta="Correo electrónico" error={errCampos.correo}>
                  {(p) => <Entrada {...p} type="email" autoComplete="email" value={form.correo} onChange={(x) => setForm({ ...form, correo: x.target.value })} />}
                </Campo>
                <Campo etiqueta="Teléfono celular" error={errCampos.telefono}>
                  {(p) => <Entrada {...p} type="tel" autoComplete="tel" value={form.telefono} onChange={(x) => setForm({ ...form, telefono: x.target.value })} />}
                </Campo>
                <Campo etiqueta="Dirección" className="sm:col-span-2">
                  {(p) => <Entrada {...p} autoComplete="street-address" maxLength={200} value={form.direccion} onChange={(x) => setForm({ ...form, direccion: x.target.value })} />}
                </Campo>
              </div>
              <ErrorApi error={errGuardar} className="mt-4" />
              <Boton type="submit" icono={Save} cargando={guardando} className="mt-5">Guardar cambios</Boton>
            </form>
          </Tarjeta>
        </div>

        <aside className="space-y-4">
          <Aviso tipo="info" titulo="¿Por qué no puedo editar el DNI o el nombre?">
            Son datos oficiales que se validan con el MINEDU. Para corregirlos, envía una solicitud con un documento que lo respalde; Secretaría la revisa y te responde.
          </Aviso>
          <Boton variante="fantasma" onClick={() => navigate('/solicitudes')}>Ver mis solicitudes</Boton>
        </aside>
      </div>

      <Modal abierto={solicitar} alCerrar={() => setSolicitar(false)} titulo="Solicitar corrección de datos" ancho="max-w-2xl">
        <FormCambioDatos estudiante={e} alCancelar={() => setSolicitar(false)}
          alEnviar={() => { setSolicitar(false); avisar('Solicitud enviada a Secretaría'); navigate('/solicitudes') }} />
      </Modal>
    </>
  )
}
