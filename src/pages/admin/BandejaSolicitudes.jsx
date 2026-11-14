import { useState } from 'react'
import { Check, ClipboardList, X } from 'lucide-react'
import { useSesion } from '../../auth/SesionContext'
import { solicitudesApi } from '../../api/servicios'
import {
  AreaTexto, Boton, Campo, Cargando, Encabezado, ErrorApi, Insignia, Modal, Paginacion, Selector, Tabla, Tarjeta, Vacio, cx, useCarga,
} from '../../components/ui'
import { DetalleSolicitud } from '../../components/DetalleSolicitud'
import { useAvisos } from '../../components/Avisos'
import { CAMPOS_FIJOS, ESTADO_SOLICITUD, MOTIVO_EXCEPCION, TIPO_SOLICITUD, fechaHora } from '../../lib/formato'

function Resolver({ s, alResolver }) {
  const [obs, setObs] = useState('')
  const [enviando, setEnviando] = useState(null)
  const [error, setError] = useState(null)
  const [errObs, setErrObs] = useState(null)

  async function decidir(decision) {
    if (decision === 'RECHAZAR' && !obs.trim()) {
      setErrObs('Indica el motivo del rechazo; el apoderado lo verá.')
      return
    }
    setErrObs(null)
    setEnviando(decision)
    setError(null)
    try {
      alResolver(await solicitudesApi.resolver(s.tipo, s.id, decision, obs.trim() || null))
    } catch (x) {
      setError(x)
    } finally {
      setEnviando(null)
    }
  }

  return (
    <div className="mt-6 border-t border-linea pt-5">
      <Campo etiqueta="Observación para el apoderado" error={errObs} ayuda="Obligatoria si rechazas la solicitud." opcional>
        {(p) => <AreaTexto {...p} maxLength={2000} value={obs} onChange={(e) => setObs(e.target.value)} />}
      </Campo>
      {s.tipo === 'CAMBIO_DATOS' && (
        <p className="mt-3 text-[0.92rem] text-sutil">Al aprobar, los datos del estudiante se actualizan con los valores solicitados.</p>
      )}
      <ErrorApi error={error} className="mt-4" />
      <div className="mt-5 flex flex-wrap justify-end gap-3">
        <Boton variante="secundario" icono={X} cargando={enviando === 'RECHAZAR'} disabled={Boolean(enviando)} onClick={() => decidir('RECHAZAR')}>Rechazar</Boton>
        <Boton icono={Check} cargando={enviando === 'APROBAR'} disabled={Boolean(enviando)} onClick={() => decidir('APROBAR')}>Aprobar</Boton>
      </div>
    </div>
  )
}

/** CU-18 y CU-19: bandeja de Secretaría. */
export default function BandejaSolicitudes() {
  const { puede, usuario } = useSesion()
  const avisar = useAvisos()
  const tipos = [
    puede('GESTIONAR_SOLICITUDES') && 'CAMBIO_DATOS',
    puede('GESTIONAR_EXCEPCIONES') && 'CASO_EXCEPCIONAL',
  ].filter(Boolean)
  const resuelve = usuario.rol === 'SECRETARIA'
  const [tipo, setTipo] = useState(tipos[0])
  const [estado, setEstado] = useState('PENDIENTE')
  const [pagina, setPagina] = useState(0)
  const [abierta, setAbierta] = useState(null)

  const { datos, error, cargando, recargar } = useCarga(
    () => solicitudesApi.listar(tipo, { estado: estado || undefined, page: pagina, size: 15, sort: 'fechaSolicitud,desc' }),
    [tipo, estado, pagina],
  )

  function resuelta(s) {
    setAbierta(null)
    avisar(s.estado === 'APROBADA' ? 'Solicitud aprobada' : 'Solicitud rechazada')
    recargar(true)
  }

  return (
    <>
      <Encabezado titulo="Solicitudes" bajada="Revisa los documentos de sustento y responde a cada apoderado." />

      <div className="mb-5 flex flex-wrap items-end gap-4">
        {tipos.length > 1 && (
          <div role="tablist" className="flex rounded-lg border border-linea bg-white p-1">
            {tipos.map((t) => (
              <button key={t} role="tab" aria-selected={tipo === t} type="button"
                onClick={() => { setTipo(t); setPagina(0) }}
                className={cx('min-h-10 rounded-md px-4 font-semibold', tipo === t ? 'bg-bosque-100 text-bosque-900' : 'text-tenue hover:text-tinta')}>
                {t === 'CAMBIO_DATOS' ? 'Cambios de datos' : 'Casos excepcionales'}
              </button>
            ))}
          </div>
        )}
        <label className="flex items-center gap-3">
          <span className="font-semibold">Estado</span>
          <span className="w-48">
            <Selector value={estado} onChange={(e) => { setEstado(e.target.value); setPagina(0) }}>
              <option value="PENDIENTE">En revisión</option>
              <option value="APROBADA">Aprobadas</option>
              <option value="RECHAZADA">Rechazadas</option>
              <option value="">Todas</option>
            </Selector>
          </span>
        </label>
      </div>

      <Tarjeta cuerpo="p-0">
        {cargando && !datos && <Cargando className="px-6" />}
        <ErrorApi error={error} className="m-5" />
        {datos?.data?.length === 0 && <Vacio icono={ClipboardList} titulo="No hay solicitudes en esta bandeja" />}
        {datos?.data?.length > 0 && (
          <>
            <Tabla columnas={['N.º', 'Estudiante', tipo === 'CAMBIO_DATOS' ? 'Datos solicitados' : 'Motivo', 'Enviada', 'Estado']}>
              {datos.data.map((s) => (
                <tr key={s.id} className="cursor-pointer hover:bg-fondo" onClick={() => setAbierta(s)}>
                  <td className="tabular text-tenue">{s.id}</td>
                  <td>
                    <button type="button" className="text-left font-semibold text-bosque-800 hover:underline" onClick={(e) => { e.stopPropagation(); setAbierta(s) }}>
                      {s.estudianteNombre}
                    </button>
                    <p className="text-[0.88rem] text-sutil">DNI {s.estudianteDni}</p>
                  </td>
                  <td className="text-tenue">
                    {s.tipo === 'CAMBIO_DATOS' ? Object.keys(s.datosSolicitados || {}).map((k) => CAMPOS_FIJOS[k] || k).join(', ') : MOTIVO_EXCEPCION[s.motivo] || s.motivo}
                  </td>
                  <td className="whitespace-nowrap text-tenue">{fechaHora(s.fechaSolicitud)}</td>
                  <td><Insignia tono={ESTADO_SOLICITUD[s.estado].tono}>{ESTADO_SOLICITUD[s.estado].texto}</Insignia></td>
                </tr>
              ))}
            </Tabla>
            <Paginacion meta={datos.meta} alCambiar={setPagina} />
          </>
        )}
      </Tarjeta>

      <Modal abierto={Boolean(abierta)} alCerrar={() => setAbierta(null)} ancho="max-w-2xl"
        titulo={abierta && `${TIPO_SOLICITUD[abierta.tipo]} N.º ${abierta.id}`}>
        {abierta && (
          <>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-lg font-semibold">{abierta.estudianteNombre}</p>
                <p className="text-sutil">DNI {abierta.estudianteDni} · enviada el {fechaHora(abierta.fechaSolicitud)}</p>
              </div>
              <Insignia tono={ESTADO_SOLICITUD[abierta.estado].tono}>{ESTADO_SOLICITUD[abierta.estado].texto}</Insignia>
            </div>
            <DetalleSolicitud s={abierta} />
            {abierta.estado === 'PENDIENTE' && resuelve && <Resolver s={abierta} alResolver={resuelta} />}
            {abierta.estado === 'PENDIENTE' && !resuelve && (
              <p className="mt-5 text-sutil">Secretaría académica es quien resuelve esta solicitud.</p>
            )}
          </>
        )}
      </Modal>
    </>
  )
}
