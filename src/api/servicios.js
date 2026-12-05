import { ApiError, api, request, descargar } from './client'

/** Un módulo por servicio del backend (documento, sección 11). */

export const authApi = {
  inicio: (hint) => api.get('/auth/sso/inicio', { hint }),
  callback: (code, state) => api.post('/auth/sso/callback', { code, state }),
  sesion: () => api.get('/auth/sesion'),
  logout: () => api.post('/auth/logout'),
}

export const estudiantesApi = {
  listar: (params) => api.page('/estudiantes', params),
  obtener: (id) => api.get(`/estudiantes/${id}`),
  actualizarContacto: (id, datos) => api.patch(`/estudiantes/${id}/contacto`, datos),
  deudas: (id) => api.get(`/estudiantes/${id}/validaciones/deudas`),
  minedu: (id) => api.get(`/estudiantes/${id}/validaciones/minedu`),
}

export const seccionesApi = {
  listar: (params) => api.get('/secciones', params),
  crear: (datos) => api.post('/secciones', datos),
  modificar: (id, datos) => api.patch(`/secciones/${id}`, datos),
}

export const matriculasApi = {
  reservar: (estudianteId, seccionId, periodoAcademico) =>
    api.post('/matriculas', { estudianteId, seccionId, periodoAcademico }),
  porEstudiante: (estudianteId) => api.get('/matriculas', { estudianteId }),
  obtener: (id) => api.get(`/matriculas/${id}`),
  constancia: (id) => descargar(`/matriculas/${id}/constancia`, { nombre: `constancia-${id}.pdf` }),
}

export const pagosApi = {
  /** Banco simulado (solo en desarrollo): dice si se puede pagar desde la web. */
  enLineaDisponible: () => api.get('/pagos/en-linea'),
  pagarEnLinea: (matriculaId) => api.post(`/matriculas/${matriculaId}/pago-en-linea`),
  /** Con comprobante se envía multipart (partes "pago" y "comprobante"); sin él, JSON. */
  manual: async (datos, comprobante) => {
    if (!comprobante) return api.post('/pagos/manuales', datos)
    const fd = new FormData()
    fd.append('pago', new Blob([JSON.stringify(datos)], { type: 'application/json' }))
    fd.append('comprobante', comprobante)
    try {
      return (await request('/pagos/manuales', { method: 'POST', body: fd })).data
    } catch (e) {
      // Un backend sin el cambio de comprobantes rechaza el multipart como solicitud inválida
      if (e.status === 415 || e.codigo === 'SOLICITUD_INVALIDA') {
        throw new ApiError(e.status, 'COMPROBANTE_NO_ADMITIDO',
          'No se pudo registrar el pago con el archivo adjunto. Quita el archivo e inténtalo de nuevo.')
      }
      throw e
    }
  },
}

function multipart(solicitud, archivos) {
  const fd = new FormData()
  fd.append('solicitud', new Blob([JSON.stringify(solicitud)], { type: 'application/json' }))
  archivos.forEach((f) => fd.append('documentos', f))
  return fd
}

const RUTA = { CAMBIO_DATOS: '/solicitudes-modificacion', CASO_EXCEPCIONAL: '/casos-excepcionales' }

export const solicitudesApi = {
  crearCambioDatos: (solicitud, archivos) =>
    request(RUTA.CAMBIO_DATOS, { method: 'POST', body: multipart(solicitud, archivos) }).then((r) => r.data),
  crearCaso: (solicitud, archivos) =>
    request(RUTA.CASO_EXCEPCIONAL, { method: 'POST', body: multipart(solicitud, archivos) }).then((r) => r.data),
  listar: (tipo, params) => api.page(RUTA[tipo], params),
  obtener: (tipo, id) => api.get(`${RUTA[tipo]}/${id}`),
  resolver: (tipo, id, decision, observacion) =>
    api.post(`${RUTA[tipo]}/${id}/resolucion`, { decision, observacion }),
  verDocumento: (tipo, id, docId) =>
    descargar(`${RUTA[tipo]}/${id}/documentos/${docId}`, { abrir: true }),
}

export const adminApi = {
  dashboard: () => api.get('/dashboard/aforo'),
  reporte: (params) => api.page('/reportes/matriculas', params),
  indicadoresReporte: (params) => api.get('/reportes/matriculas/indicadores', params),
  exportar: (params) => descargar('/reportes/matriculas/exportacion', { params, nombre: 'reporte-matriculas.xlsx' }),
  auditoria: (params) => api.page('/auditoria', params),
}

export const notificacionesApi = {
  listar: (params) => api.page('/notificaciones', params),
  marcarLeida: (id) => api.post(`/notificaciones/${id}/leida`),
}
