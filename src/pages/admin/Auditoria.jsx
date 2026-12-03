import { useEffect, useState } from 'react'
import { Search, ShieldCheck } from 'lucide-react'
import { adminApi } from '../../api/servicios'
import { Boton, Campo, Cargando, Encabezado, Entrada, ErrorApi, Paginacion, Tabla, Tarjeta, Vacio } from '../../components/ui'
import { diaAIso, fechaHora } from '../../lib/formato'

const INICIAL = { accion: '', desde: '', hasta: '' }

/** Registro de operaciones críticas: usuario, fecha, hora, IP y acción. */
export default function Auditoria() {
  const [filtros, setFiltros] = useState(INICIAL)
  const [aplicados, setAplicados] = useState(INICIAL)
  const [pagina, setPagina] = useState(0)
  const [estado, setEstado] = useState({ cargando: true })

  useEffect(() => {
    setEstado((e) => ({ ...e, cargando: true, error: null }))
    adminApi.auditoria({
      accion: aplicados.accion.trim().toUpperCase().replace(/\s+/g, '_') || undefined,
      desde: diaAIso(aplicados.desde),
      hasta: diaAIso(aplicados.hasta, true),
      page: pagina, size: 25, sort: 'fechaHora,desc',
    }).then((r) => setEstado({ r })).catch((error) => setEstado({ error }))
  }, [aplicados, pagina])

  return (
    <>
      <Encabezado titulo="Auditoría" bajada="Quién hizo qué y cuándo: inicios de sesión, reservas, pagos y resoluciones." />
      <Tarjeta className="mb-6">
        <form onSubmit={(e) => { e.preventDefault(); setPagina(0); setAplicados({ ...filtros }) }} className="grid gap-4 sm:grid-cols-[1fr_12rem_12rem_auto] sm:items-end">
          <Campo etiqueta="Acción" ayuda="Por ejemplo: RESERVA_VACANTE, INICIO_SESION">
            {(p) => <Entrada {...p} value={filtros.accion} onChange={(e) => setFiltros({ ...filtros, accion: e.target.value })} />}
          </Campo>
          <Campo etiqueta="Desde">{(p) => <Entrada {...p} type="date" value={filtros.desde} onChange={(e) => setFiltros({ ...filtros, desde: e.target.value })} />}</Campo>
          <Campo etiqueta="Hasta">{(p) => <Entrada {...p} type="date" value={filtros.hasta} onChange={(e) => setFiltros({ ...filtros, hasta: e.target.value })} />}</Campo>
          <Boton type="submit" icono={Search} className="sm:mb-[1.85rem]">Filtrar</Boton>
        </form>
      </Tarjeta>

      <Tarjeta cuerpo="p-0">
        {estado.cargando && <Cargando className="px-6" />}
        <ErrorApi error={estado.error} className="m-5" />
        {estado.r?.data?.length === 0 && <Vacio icono={ShieldCheck} titulo="No hay registros con estos filtros" />}
        {estado.r?.data?.length > 0 && (
          <>
            <Tabla columnas={['Fecha y hora', 'Usuario', 'Acción', 'Detalle', 'IP']}>
              {estado.r.data.map((a) => (
                <tr key={a.id}>
                  <td className="whitespace-nowrap text-tenue">{fechaHora(a.fechaHora)}</td>
                  <td className="font-semibold">{a.usuario || '—'}</td>
                  <td className="whitespace-nowrap text-[0.9rem]">{a.accion}</td>
                  <td className="text-tenue">{a.descripcion}</td>
                  <td className="tabular text-[0.9rem] text-sutil">{a.direccionIp || '—'}</td>
                </tr>
              ))}
            </Tabla>
            <Paginacion meta={estado.r.meta} alCambiar={setPagina} />
          </>
        )}
      </Tarjeta>
    </>
  )
}
