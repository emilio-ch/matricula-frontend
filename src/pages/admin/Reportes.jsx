import { useEffect, useMemo, useState } from 'react'
import { FileSpreadsheet, ScrollText, Search } from 'lucide-react'
import { useSesion } from '../../auth/SesionContext'
import { adminApi, seccionesApi } from '../../api/servicios'
import {
  Boton, Campo, Cargando, Encabezado, Entrada, ErrorApi, Insignia, Paginacion, Selector, Tabla, Tarjeta, Vacio,
} from '../../components/ui'
import { useAvisos } from '../../components/Avisos'
import { ESTADO_MATRICULA, PERIODO, fecha, nivel } from '../../lib/formato'

const INICIAL = { periodo: PERIODO, gradoId: '', seccionId: '', estado: '', desde: '', hasta: '' }

function Indicador({ etiqueta, valor }) {
  return (
    <div className="bg-white px-5 py-4">
      <p className="text-tenue">{etiqueta}</p>
      <p className="mt-1 font-display text-4xl leading-none tabular">{valor ?? '—'}</p>
    </div>
  )
}

/** CU-21: reportes de matrícula filtrados y exportables a Excel. */
export default function Reportes() {
  const { puede } = useSesion()
  const avisar = useAvisos()
  const [filtros, setFiltros] = useState(INICIAL)
  const [aplicados, setAplicados] = useState(INICIAL)
  const [pagina, setPagina] = useState(0)
  const [estado, setEstado] = useState({ cargando: true })
  const [secciones, setSecciones] = useState([])
  const [exportando, setExportando] = useState(false)
  const [indicadores, setIndicadores] = useState(null)
  const [errFechas, setErrFechas] = useState(null)

  useEffect(() => {
    if (puede('CONSULTAR_SECCIONES', 'GESTIONAR_SECCIONES')) seccionesApi.listar().then(setSecciones).catch(() => {})
  }, [puede])

  const grados = useMemo(() => {
    const m = new Map()
    secciones.forEach((s) => m.set(s.gradoId, { id: s.gradoId, texto: `${s.gradoNombre} de ${nivel(s.nivel)}` }))
    return [...m.values()]
  }, [secciones])

  useEffect(() => {
    setEstado((e) => ({ ...e, cargando: true, error: null }))
    adminApi.reporte({ ...aplicados, page: pagina, size: 20, sort: 'id,desc' })
      .then((r) => setEstado({ r }))
      .catch((error) => setEstado({ error }))
  }, [aplicados, pagina])

  // RF22: los indicadores usan los mismos filtros que la tabla y la exportación
  useEffect(() => {
    setIndicadores(null)
    adminApi.indicadoresReporte(aplicados).then(setIndicadores).catch(() => setIndicadores(null))
  }, [aplicados])

  function aplicar(e) {
    e.preventDefault()
    if (filtros.desde && filtros.hasta && filtros.desde > filtros.hasta) {
      setErrFechas('La fecha “hasta” debe ser posterior a “desde”.')
      return
    }
    setErrFechas(null)
    setPagina(0)
    setAplicados({ ...filtros })
  }

  async function exportar() {
    setExportando(true)
    try { await adminApi.exportar(aplicados) } catch (x) { avisar(x.message, 'error') } finally { setExportando(false) }
  }

  const set = (k) => (e) => setFiltros({ ...filtros, [k]: e.target.value, ...(k === 'gradoId' ? { seccionId: '' } : {}) })
  const seccionesDelGrado = secciones.filter((s) => !filtros.gradoId || String(s.gradoId) === filtros.gradoId)

  return (
    <>
      <Encabezado titulo="Reportes de matrícula"
        bajada="Filtra las matrículas y reservas, y descarga el resultado en Excel."
        accion={<Boton variante="secundario" icono={FileSpreadsheet} onClick={exportar} cargando={exportando}>Exportar a Excel</Boton>} />

      <Tarjeta className="mb-6">
        <form onSubmit={aplicar} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Campo etiqueta="Periodo">{(p) => <Entrada {...p} value={filtros.periodo} onChange={set('periodo')} maxLength={4} inputMode="numeric" />}</Campo>
          <Campo etiqueta="Estado">
            {(p) => (
              <Selector {...p} value={filtros.estado} onChange={set('estado')}>
                <option value="">Todos</option>
                {Object.entries(ESTADO_MATRICULA).map(([k, v]) => <option key={k} value={k}>{v.texto}</option>)}
              </Selector>
            )}
          </Campo>
          {grados.length > 0 && (
            <Campo etiqueta="Grado">
              {(p) => (
                <Selector {...p} value={filtros.gradoId} onChange={set('gradoId')}>
                  <option value="">Todos</option>
                  {grados.map((g) => <option key={g.id} value={g.id}>{g.texto}</option>)}
                </Selector>
              )}
            </Campo>
          )}
          {secciones.length > 0 && (
            <Campo etiqueta="Sección">
              {(p) => (
                <Selector {...p} value={filtros.seccionId} onChange={set('seccionId')}>
                  <option value="">Todas</option>
                  {seccionesDelGrado.map((s) => <option key={s.id} value={s.id}>{s.gradoNombre} · {s.nombre}</option>)}
                </Selector>
              )}
            </Campo>
          )}
          <Campo etiqueta="Desde" error={errFechas}>{(p) => <Entrada {...p} type="date" value={filtros.desde} onChange={set('desde')} />}</Campo>
          <Campo etiqueta="Hasta">{(p) => <Entrada {...p} type="date" value={filtros.hasta} onChange={set('hasta')} />}</Campo>
          <div className="flex flex-wrap items-end gap-3 sm:col-span-2 lg:col-span-3">
            <Boton type="submit" icono={Search}>Aplicar filtros</Boton>
            <Boton variante="fantasma" onClick={() => { setFiltros(INICIAL); setAplicados(INICIAL); setPagina(0) }}>Limpiar</Boton>
          </div>
        </form>
      </Tarjeta>

      <div className="mb-6 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-linea bg-linea lg:grid-cols-4">
        <Indicador etiqueta="Total con estos filtros" valor={indicadores?.total} />
        <Indicador etiqueta="Matriculados" valor={indicadores?.matriculados} />
        <Indicador etiqueta="Reservas pendientes" valor={indicadores?.reservasPendientes} />
        <Indicador etiqueta="Reservas caducadas" valor={indicadores?.expiradas} />
      </div>

      <Tarjeta cuerpo="p-0">
        {estado.cargando && <Cargando className="px-6" />}
        <ErrorApi error={estado.error} className="m-5" />
        {estado.r?.data?.length === 0 && <Vacio icono={ScrollText} titulo="No hay matrículas con estos filtros" />}
        {estado.r?.data?.length > 0 && (
          <>
            <Tabla columnas={['Estudiante', 'DNI', 'Grado y sección', 'Fecha', 'Estado']}>
              {estado.r.data.map((f) => (
                <tr key={f.matriculaId}>
                  <td className="font-semibold">{f.estudiante}</td>
                  <td className="tabular text-tenue">{f.dni}</td>
                  <td>{f.grado} · {f.seccion}</td>
                  <td className="whitespace-nowrap text-tenue">{fecha(f.fecha)}</td>
                  <td><Insignia tono={ESTADO_MATRICULA[f.estado]?.tono}>{ESTADO_MATRICULA[f.estado]?.texto || f.estado}</Insignia></td>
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
