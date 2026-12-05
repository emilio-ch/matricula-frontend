import { useMemo, useState } from 'react'
import { LayoutGrid, Lock, LockOpen, Pencil, Plus } from 'lucide-react'
import { useSesion } from '../../auth/SesionContext'
import { seccionesApi } from '../../api/servicios'
import {
  Aviso, Boton, Campo, Cargando, Encabezado, Entrada, ErrorApi, Insignia, Modal, Selector, Tabla, Tarjeta, Vacio, useCarga,
} from '../../components/ui'
import { Medidor } from '../../components/estudiante'
import { useAvisos } from '../../components/Avisos'
import { estadoSeccion, nivel } from '../../lib/formato'

function FormSeccion({ seccion, grados, alGuardar, alCancelar }) {
  const nueva = !seccion
  const [f, setF] = useState({
    gradoId: seccion?.gradoId || grados[0]?.id || '',
    nombre: seccion?.nombre || '',
    aforoMaximo: seccion?.aforoMaximo || 30,
    aula: seccion?.aula || '',
    docenteResponsable: seccion?.docenteResponsable || '',
  })
  const [errores, setErrores] = useState({})
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState(null)
  const minimo = seccion ? seccion.ocupadas + seccion.reservadas : 1

  async function guardar(e) {
    e.preventDefault()
    const err = {}
    const aforo = Number(f.aforoMaximo)
    if (nueva && !f.gradoId) err.gradoId = 'Elige el grado.'
    if (nueva && !f.nombre.trim()) err.nombre = 'Escribe el nombre de la sección, por ejemplo A.'
    if (!Number.isInteger(aforo) || aforo < 1 || aforo > 200) err.aforoMaximo = 'El aforo debe ser un número entre 1 y 200.'
    else if (aforo < minimo) err.aforoMaximo = `No puede ser menor que los ${minimo} lugares ya ocupados o reservados.`
    setErrores(err)
    if (Object.keys(err).length) return
    setEnviando(true)
    setError(null)
    try {
      const datos = { aforoMaximo: aforo, aula: f.aula.trim() || null, docenteResponsable: f.docenteResponsable.trim() || null }
      const r = nueva
        ? await seccionesApi.crear({ ...datos, gradoId: Number(f.gradoId), nombre: f.nombre.trim() })
        : await seccionesApi.modificar(seccion.id, datos)
      alGuardar(r, nueva)
    } catch (x) {
      setError(x)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form onSubmit={guardar} noValidate className="space-y-4">
      {nueva && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo etiqueta="Grado" error={errores.gradoId}>
            {(p) => (
              <Selector {...p} value={f.gradoId} onChange={(e) => setF({ ...f, gradoId: e.target.value })}>
                {grados.map((g) => <option key={g.id} value={g.id}>{g.nombre} de {nivel(g.nivel)}</option>)}
              </Selector>
            )}
          </Campo>
          <Campo etiqueta="Nombre de la sección" error={errores.nombre}>
            {(p) => <Entrada {...p} maxLength={10} value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} placeholder="A" />}
          </Campo>
        </div>
      )}
      <Campo etiqueta="Aforo máximo" error={errores.aforoMaximo} ayuda={seccion ? `Ocupados o reservados ahora: ${minimo}.` : 'Número de estudiantes que admite el aula.'}>
        {(p) => <Entrada {...p} type="number" min={minimo} max={200} inputMode="numeric" value={f.aforoMaximo} onChange={(e) => setF({ ...f, aforoMaximo: e.target.value })} />}
      </Campo>
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo etiqueta="Aula" opcional>
          {(p) => <Entrada {...p} maxLength={50} value={f.aula} onChange={(e) => setF({ ...f, aula: e.target.value })} />}
        </Campo>
        <Campo etiqueta="Docente responsable" opcional>
          {(p) => <Entrada {...p} maxLength={150} value={f.docenteResponsable} onChange={(e) => setF({ ...f, docenteResponsable: e.target.value })} />}
        </Campo>
      </div>
      <ErrorApi error={error} />
      <div className="flex justify-end gap-3 pt-2">
        <Boton variante="secundario" onClick={alCancelar}>Cancelar</Boton>
        <Boton type="submit" cargando={enviando}>{nueva ? 'Crear sección' : 'Guardar cambios'}</Boton>
      </div>
    </form>
  )
}

/** CU-22, CU-23 y CU-24. */
export default function Secciones() {
  const { puede } = useSesion()
  const gestiona = puede('GESTIONAR_SECCIONES')
  const avisar = useAvisos()
  const { datos: lista, error, cargando, setDatos } = useCarga(() => seccionesApi.listar(), [])
  const [filtro, setFiltro] = useState('')
  const [editando, setEditando] = useState(null) // null | 'nueva' | sección
  const [cambiandoEstado, setCambiandoEstado] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const [errEstado, setErrEstado] = useState(null)

  const grados = useMemo(() => {
    const m = new Map()
    lista?.forEach((s) => m.set(s.gradoId, { id: s.gradoId, nombre: s.gradoNombre, nivel: s.nivel }))
    return [...m.values()]
  }, [lista])

  const visibles = (lista || []).filter((s) => !filtro || String(s.gradoId) === filtro)

  function guardada(s, nueva) {
    setDatos((l) => (nueva ? [...l, s] : l.map((x) => (x.id === s.id ? s : x))))
    setEditando(null)
    avisar(nueva ? 'Sección creada' : 'Sección actualizada')
  }

  async function alternarEstado() {
    const s = cambiandoEstado
    setEnviando(true)
    setErrEstado(null)
    try {
      const r = await seccionesApi.modificar(s.id, { estado: s.estado === 'ABIERTA' ? 'CERRADA' : 'ABIERTA' })
      setDatos((l) => l.map((x) => (x.id === r.id ? r : x)))
      setCambiandoEstado(null)
      avisar(r.estado === 'CERRADA' ? 'Sección cerrada' : 'Sección reabierta')
    } catch (x) {
      setErrEstado(x)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <>
      <Encabezado
        titulo="Secciones"
        bajada="Crea secciones, ajusta su aforo y cierra las que ya no deben recibir reservas."
        accion={gestiona && <Boton icono={Plus} onClick={() => setEditando('nueva')} disabled={!grados.length}>Nueva sección</Boton>}
      />
      {cargando && <Cargando />}
      <ErrorApi error={error} />
      {lista && (
        <Tarjeta cuerpo="p-0">
          <div className="flex flex-wrap items-center gap-3 border-b border-linea px-5 py-4">
            <label htmlFor="f-grado" className="font-semibold">Grado</label>
            <div className="w-64">
              <Selector id="f-grado" value={filtro} onChange={(e) => setFiltro(e.target.value)}>
                <option value="">Todos los grados</option>
                {grados.map((g) => <option key={g.id} value={g.id}>{g.nombre} de {nivel(g.nivel)}</option>)}
              </Selector>
            </div>
          </div>
          {visibles.length === 0 ? (
            <Vacio icono={LayoutGrid} titulo="No hay secciones registradas" />
          ) : (
            <Tabla columnas={['Sección', 'Aula y docente', 'Ocupación', 'Estado', ...(gestiona ? [''] : [])]}>
              {visibles.map((s) => (
                <tr key={s.id}>
                  <td>
                    <p className="font-semibold">{s.gradoNombre} · {s.nombre}</p>
                    <p className="text-[0.88rem] text-sutil">{nivel(s.nivel)}</p>
                  </td>
                  <td className="text-tenue">{[s.aula, s.docenteResponsable].filter(Boolean).join(' · ') || '—'}</td>
                  <td className="w-64">
                    <p className="mb-1.5 text-[0.92rem]"><strong>{s.vacantes}</strong> {s.vacantes === 1 ? 'vacante' : 'vacantes'} de {s.aforoMaximo}</p>
                    <Medidor aforo={s.aforoMaximo} ocupadas={s.ocupadas} reservadas={s.reservadas} compacto />
                  </td>
                  <td>
                    {(() => {
                      const e = estadoSeccion(s.estado, s.vacantes, s.reservadas)
                      return (
                        <>
                          <Insignia tono={e.tono} className="whitespace-nowrap">{e.texto}</Insignia>
                          {e.detalle && <p className="mt-1 max-w-48 text-[0.85rem] text-sutil">{e.detalle}</p>}
                        </>
                      )
                    })()}
                  </td>
                  {gestiona && (
                    <td className="whitespace-nowrap text-right">
                      <Boton tam="sm" variante="fantasma" icono={Pencil} onClick={() => setEditando(s)} aria-label={`Editar sección ${s.nombre}`}>Editar</Boton>
                      <Boton tam="sm" variante="fantasma" icono={s.estado === 'ABIERTA' ? Lock : LockOpen}
                        onClick={() => { setErrEstado(null); setCambiandoEstado(s) }}>
                        {s.estado === 'ABIERTA' ? 'Cerrar' : 'Reabrir'}
                      </Boton>
                    </td>
                  )}
                </tr>
              ))}
            </Tabla>
          )}
        </Tarjeta>
      )}

      <Modal abierto={Boolean(editando)} alCerrar={() => setEditando(null)}
        titulo={editando === 'nueva' ? 'Nueva sección' : `Editar sección ${editando?.gradoNombre} · ${editando?.nombre}`}>
        {editando && (
          <FormSeccion key={editando === 'nueva' ? 'n' : editando.id} seccion={editando === 'nueva' ? null : editando}
            grados={grados} alGuardar={guardada} alCancelar={() => setEditando(null)} />
        )}
      </Modal>

      <Modal abierto={Boolean(cambiandoEstado)} alCerrar={() => !enviando && setCambiandoEstado(null)}
        titulo={cambiandoEstado?.estado === 'ABIERTA' ? 'Cerrar sección' : 'Reabrir sección'}
        pie={<>
          <Boton variante="secundario" onClick={() => setCambiandoEstado(null)} disabled={enviando}>Cancelar</Boton>
          <Boton variante={cambiandoEstado?.estado === 'ABIERTA' ? 'peligro' : 'primario'} onClick={alternarEstado} cargando={enviando}
            disabled={cambiandoEstado?.estado !== 'ABIERTA' && cambiandoEstado?.vacantes <= 0}>
            {cambiandoEstado?.estado === 'ABIERTA' ? 'Cerrar sección' : 'Reabrir sección'}
          </Boton>
        </>}>
        {cambiandoEstado && (
          <div className="space-y-4">
            {cambiandoEstado.estado === 'ABIERTA' ? (
              <>
                <p>La sección <strong>{cambiandoEstado.gradoNombre} · {cambiandoEstado.nombre}</strong> dejará de recibir nuevas reservas.</p>
                {cambiandoEstado.reservadas > 0 && (
                  <Aviso tipo="info">
                    Las {cambiandoEstado.reservadas} familias con reserva vigente conservan su vacante y pueden pagar con normalidad.
                  </Aviso>
                )}
              </>
            ) : (
              <>
                <p>La sección volverá a aparecer para los apoderados y podrá recibir reservas mientras tenga vacantes.</p>
                {cambiandoEstado.vacantes <= 0 && (
                  <Aviso tipo="alerta">
                    Ahora no tiene vacantes ({cambiandoEstado.ocupadas} matriculados de {cambiandoEstado.aforoMaximo}).
                    Solo se puede reabrir una sección con capacidad disponible: primero aumenta el aforo con Editar.
                  </Aviso>
                )}
              </>
            )}
            <ErrorApi error={errEstado} />
          </div>
        )}
      </Modal>
    </>
  )
}
