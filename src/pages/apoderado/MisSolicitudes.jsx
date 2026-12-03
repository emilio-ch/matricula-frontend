import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChevronDown, ClipboardList, FilePlus2, PencilLine } from 'lucide-react'
import { useEstudiantes } from '../../lib/EstudiantesContext'
import { solicitudesApi } from '../../api/servicios'
import { Boton, Cargando, Encabezado, ErrorApi, Insignia, Modal, Tarjeta, Vacio, cx } from '../../components/ui'
import { DetalleSolicitud } from '../../components/DetalleSolicitud'
import { FormCambioDatos, FormCasoExcepcional } from '../../components/solicitudes'
import { useAvisos } from '../../components/Avisos'
import { ESTADO_SOLICITUD, TIPO_SOLICITUD, fechaHora } from '../../lib/formato'

/** CU-26 y CU-27: registrar casos excepcionales y seguir el estado de los trámites. */
export default function MisSolicitudes() {
  const { actual, lista: estudiantes, recargar: recargarEstudiantes } = useEstudiantes()
  const avisar = useAvisos()
  const [params, setParams] = useSearchParams()
  const [estado, setEstado] = useState({ cargando: true })
  const [abierta, setAbierta] = useState(null)
  const [nueva, setNueva] = useState(params.get('nueva') === 'caso' ? 'CASO_EXCEPCIONAL' : null)
  const [estudianteId, setEstudianteId] = useState(null)

  const cargar = useCallback(async () => {
    setEstado((e) => ({ ...e, cargando: true }))
    try {
      const [a, b] = await Promise.all([
        solicitudesApi.listar('CAMBIO_DATOS', { size: 50 }),
        solicitudesApi.listar('CASO_EXCEPCIONAL', { size: 50 }),
      ])
      const lista = [...(a.data || []), ...(b.data || [])].sort((x, y) => new Date(y.fechaSolicitud) - new Date(x.fechaSolicitud))
      setEstado({ lista })
    } catch (error) {
      setEstado({ error })
    }
  }, [])
  useEffect(() => { cargar() }, [cargar])

  useEffect(() => { if (actual && !estudianteId) setEstudianteId(actual.id) }, [actual, estudianteId])
  const elegido = estudiantes.find((e) => e.id === estudianteId) || actual

  function cerrarNueva() {
    setNueva(null)
    if (params.get('nueva')) setParams({}, { replace: true })
  }
  function enviada(s) {
    cerrarNueva()
    avisar('Solicitud enviada a Secretaría')
    setEstado((e) => ({ lista: [s, ...(e.lista || [])] }))
    setAbierta(s.id)
    recargarEstudiantes()
  }

  return (
    <>
      <Encabezado
        titulo="Mis solicitudes"
        bajada="Aquí ves el estado de tus trámites con Secretaría y puedes registrar uno nuevo."
        accion={
          <div className="flex flex-wrap gap-3">
            <Boton variante="secundario" icono={PencilLine} onClick={() => setNueva('CAMBIO_DATOS')} disabled={!actual}>Corregir datos</Boton>
            <Boton icono={FilePlus2} onClick={() => setNueva('CASO_EXCEPCIONAL')} disabled={!actual}>Caso excepcional</Boton>
          </div>
        }
      />

      <Tarjeta cuerpo="p-0">
        {estado.cargando && !estado.lista && <Cargando className="px-6" />}
        <ErrorApi error={estado.error} className="m-5" />
        {estado.lista?.length === 0 && (
          <Vacio icono={ClipboardList} titulo="Todavía no tienes solicitudes">
            Si necesitas corregir un dato oficial o tu caso no encaja en el proceso regular, regístralo aquí.
          </Vacio>
        )}
        {estado.lista?.length > 0 && (
          <ul className="divide-y divide-linea">
            {estado.lista.map((s) => {
              const est = ESTADO_SOLICITUD[s.estado]
              const open = abierta === s.id
              return (
                <li key={`${s.tipo}-${s.id}`}>
                  <button type="button" aria-expanded={open} onClick={() => setAbierta(open ? null : s.id)}
                    className="flex w-full flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4 text-left hover:bg-fondo sm:px-6">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{TIPO_SOLICITUD[s.tipo]} · {s.estudianteNombre}</p>
                      <p className="text-[0.92rem] text-sutil">Enviada el {fechaHora(s.fechaSolicitud)} · N.º {s.id}</p>
                    </div>
                    <Insignia tono={est.tono}>{est.texto}</Insignia>
                    <ChevronDown className={cx('size-5 text-sutil transition-transform', open && 'rotate-180')} aria-hidden />
                  </button>
                  {open && <div className="border-t border-linea bg-[#fbfcfb] px-5 py-5 sm:px-6"><DetalleSolicitud s={s} /></div>}
                </li>
              )
            })}
          </ul>
        )}
      </Tarjeta>

      <Modal abierto={Boolean(nueva)} alCerrar={cerrarNueva} ancho="max-w-2xl"
        titulo={nueva === 'CAMBIO_DATOS' ? 'Solicitar corrección de datos' : 'Registrar caso excepcional'}>
        {estudiantes.length > 1 && (
          <label className="mb-5 block">
            <span className="mb-1.5 block font-semibold">Estudiante</span>
            <select className="block min-h-12 w-full rounded-lg border border-[#c9d2cc] px-3" value={estudianteId || ''} onChange={(e) => setEstudianteId(Number(e.target.value))}>
              {estudiantes.map((e) => <option key={e.id} value={e.id}>{e.nombres} {e.apellidos}</option>)}
            </select>
          </label>
        )}
        {elegido && nueva === 'CAMBIO_DATOS' && <FormCambioDatos key={elegido.id} estudiante={elegido} alEnviar={enviada} alCancelar={cerrarNueva} />}
        {elegido && nueva === 'CASO_EXCEPCIONAL' && <FormCasoExcepcional key={elegido.id} estudiante={elegido} alEnviar={enviada} alCancelar={cerrarNueva} />}
      </Modal>
    </>
  )
}
