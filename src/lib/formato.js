export const PERIODO = import.meta.env.VITE_PERIODO || '2027'
const ZONA = 'America/Lima'

export function soles(monto) {
  if (monto === null || monto === undefined || monto === '') return '—'
  const n = Number(monto)
  return 'S/ ' + n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export function fecha(valor, opciones = {}) {
  if (!valor) return '—'
  const d = typeof valor === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(valor) ? new Date(valor + 'T12:00:00-05:00') : new Date(valor)
  return d.toLocaleDateString('es-PE', { timeZone: ZONA, day: 'numeric', month: 'long', year: 'numeric', ...opciones })
}

export function fechaHora(valor) {
  if (!valor) return '—'
  return new Date(valor).toLocaleString('es-PE', {
    timeZone: ZONA, day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

/** Convierte un datetime-local (hora de Lima) a ISO UTC para el backend. */
export function limaAIso(local) {
  if (!local) return null
  return new Date(local + ':00-05:00').toISOString()
}

/** Fecha AAAA-MM-DD (hora de Lima) a inicio/fin de día ISO. */
export function diaAIso(dia, fin = false) {
  if (!dia) return undefined
  return new Date(`${dia}T${fin ? '23:59:59' : '00:00:00'}-05:00`).toISOString()
}

export function iniciales(nombre = '') {
  return nombre.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase()
}

export function primerNombre(nombre = '') {
  return nombre.split(/\s+/)[0] || ''
}

export const ESTADO_MATRICULA = {
  RESERVA_PENDIENTE: { texto: 'Reserva pendiente de pago', tono: 'ambar' },
  MATRICULADO: { texto: 'Matriculado', tono: 'bosque' },
  EXPIRADA: { texto: 'Reserva caducada', tono: 'ladrillo' },
}

export const ESTADO_SOLICITUD = {
  PENDIENTE: { texto: 'En revisión', tono: 'ambar' },
  APROBADA: { texto: 'Aprobada', tono: 'bosque' },
  RECHAZADA: { texto: 'Rechazada', tono: 'ladrillo' },
}

export const TIPO_SOLICITUD = {
  CAMBIO_DATOS: 'Cambio de datos',
  CASO_EXCEPCIONAL: 'Caso excepcional',
}

export const MOTIVO_EXCEPCION = {
  FUERA_DE_FECHA: 'Matrícula fuera de fecha',
  REINCORPORACION_SALUD: 'Reincorporación por salud',
  TRASLADO: 'Traslado de otro colegio',
  OTRO: 'Otro motivo',
}

export const CAMPOS_FIJOS = {
  dni: 'DNI',
  nombres: 'Nombres',
  apellidos: 'Apellidos',
  fechaNacimiento: 'Fecha de nacimiento',
  genero: 'Género',
}

export const RESULTADO_PAGO = {
  CONFIRMADO: 'Pago registrado. La matrícula quedó confirmada.',
  TARDIO: 'Pago registrado fuera del plazo de reserva. Requiere reubicación o devolución.',
  REUBICACION_REQUERIDA: 'La reserva venció y la sección ya no tiene vacante. Gestiona la reubicación.',
}

export const NIVEL = { INICIAL: 'Inicial', PRIMARIA: 'Primaria', SECUNDARIA: 'Secundaria' }
export const nivel = (n) => NIVEL[n?.toUpperCase?.()] || n || '—'

export const GENERO = { F: 'Femenino', M: 'Masculino' }
export const genero = (g) => GENERO[g] || g || '—'

/** "matriculado" o "matriculada" según el género del estudiante (F/M). */
export const matriculado = (g) => (String(g || '').toUpperCase().startsWith('F') ? 'matriculada' : 'matriculado')

/**
 * Estado visible de una sección.
 * - Sin vacantes porque hay reservas por pagar: sigue "Abierta" pero no acepta nuevas matrículas.
 * - Cuando el pago confirma la última vacante, el backend la cambia a CERRADA.
 */
export function estadoSeccion(estado, vacantes, reservas) {
  if (estado !== 'ABIERTA') return { texto: 'Cerrada', tono: 'neutro', bloqueada: true }
  if (vacantes <= 0) {
    return {
      texto: 'Abierta · sin vacantes',
      tono: 'ambar',
      bloqueada: true,
      detalle: reservas > 0
        ? `${reservas} ${reservas === 1 ? 'pago por validar' : 'pagos por validar'}. No recibe nuevas matrículas.`
        : 'No recibe nuevas matrículas.',
    }
  }
  return { texto: 'Abierta', tono: 'bosque', bloqueada: false }
}
