import { useState } from 'react'
import { ExternalLink, FileText } from 'lucide-react'
import { solicitudesApi } from '../api/servicios'
import { useAvisos } from './Avisos'
import { CAMPOS_FIJOS, MOTIVO_EXCEPCION, fecha, fechaHora, genero } from '../lib/formato'

/** Cuerpo común del detalle de una solicitud, para el apoderado y para Secretaría. */
export function DetalleSolicitud({ s }) {
  const avisar = useAvisos()
  const [abriendo, setAbriendo] = useState(null)

  async function ver(doc) {
    setAbriendo(doc.id)
    try { await solicitudesApi.verDocumento(s.tipo, s.id, doc.id) } catch (e) { avisar(e.message, 'error') } finally { setAbriendo(null) }
  }

  const datos = s.datosSolicitados && Object.entries(s.datosSolicitados)
  return (
    <div className="space-y-4">
      {s.motivo && (
        <p><span className="text-tenue">Motivo: </span><strong>{MOTIVO_EXCEPCION[s.motivo] || s.motivo}</strong></p>
      )}
      {datos?.length > 0 && (
        <div>
          <p className="mb-2 text-tenue">Datos solicitados</p>
          <dl className="divide-y divide-linea rounded-lg border border-linea">
            {datos.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 px-4 py-2.5">
                <dt className="text-tenue">{CAMPOS_FIJOS[k] || k}</dt>
                <dd className="text-right font-semibold">{k === 'fechaNacimiento' ? fecha(v) : k === 'genero' ? genero(v) : v}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
      {s.descripcion && (
        <div>
          <p className="mb-1 text-tenue">{s.tipo === 'CAMBIO_DATOS' ? 'Justificación' : 'Descripción'}</p>
          <p className="whitespace-pre-line rounded-lg bg-fondo px-4 py-3">{s.descripcion}</p>
        </div>
      )}
      {s.documentos?.length > 0 && (
        <div>
          <p className="mb-2 text-tenue">Documentos adjuntos</p>
          <ul className="space-y-2">
            {s.documentos.map((d) => (
              <li key={d.id}>
                <button type="button" onClick={() => ver(d)} disabled={abriendo === d.id}
                  className="flex w-full items-center gap-3 rounded-lg border border-linea px-3 py-2.5 text-left hover:bg-bosque-50">
                  <FileText className="size-5 shrink-0 text-bosque-700" aria-hidden />
                  <span className="min-w-0 flex-1 truncate">{d.nombreArchivo}</span>
                  <span className="flex items-center gap-1 text-[0.9rem] font-semibold text-bosque-800">
                    {abriendo === d.id ? 'Abriendo…' : <>Ver <ExternalLink className="size-4" aria-hidden /></>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {s.estado !== 'PENDIENTE' && (
        <div className="rounded-lg border border-linea px-4 py-3">
          <p className="text-tenue">Respuesta de Secretaría · {fechaHora(s.fechaRespuesta)}</p>
          <p className="mt-1">{s.observacion || (s.estado === 'APROBADA' ? 'Solicitud aprobada.' : 'Solicitud rechazada.')}</p>
        </div>
      )}
    </div>
  )
}
