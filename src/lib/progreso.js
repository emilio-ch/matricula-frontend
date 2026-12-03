export const PASOS = [
  { id: 'verificacion', titulo: 'Verificación', detalle: 'Pagos del año anterior y datos ante el MINEDU' },
  { id: 'datos', titulo: 'Datos del estudiante', detalle: 'Revisa la información y tu contacto' },
  { id: 'seccion', titulo: 'Selección de sección', detalle: 'Elige entre las secciones con vacantes' },
  { id: 'pago', titulo: 'Reserva y pago', detalle: 'Paga con tu código en un plazo de 48 horas' },
]

/** Cuántos pasos están completos según la matrícula vigente del estudiante. */
export function pasosCompletos(estudiante) {
  const m = estudiante?.matriculaActual
  if (m?.estado === 'MATRICULADO') return 4
  if (m?.estado === 'RESERVA_PENDIENTE') return 3
  return 0
}

/** Texto y tono del estado general del estudiante en el periodo. */
export function estadoEstudiante(estudiante) {
  const m = estudiante?.matriculaActual
  if (m?.estado === 'MATRICULADO') return { texto: 'Matriculado', tono: 'bosque' }
  if (m?.estado === 'RESERVA_PENDIENTE') return { texto: 'Reserva pendiente de pago', tono: 'ambar' }
  if (estudiante?.condicion === 'NO_REGULAR' && !estudiante?.excepcionAprobada) return { texto: 'Requiere aprobación de Secretaría', tono: 'cielo' }
  return { texto: 'Pendiente de matrícula', tono: 'neutro' }
}
