/**
 * Cliente HTTP del portal.
 * - Desempaqueta el sobre estándar del backend: { data, meta, error{codigo,mensaje,detalles} }.
 * - Envía el JWT en Authorization y guarda el token renovado que llega en X-Renewed-Token.
 * - Ante 401 avisa a la sesión para que cierre y vuelva al inicio.
 */
export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1').replace(/\/$/, '')

const TOKEN_KEY = 'sdj.token'

export const tokenStore = {
  get: () => sessionStorage.getItem(TOKEN_KEY),
  set: (t) => sessionStorage.setItem(TOKEN_KEY, t),
  clear: () => sessionStorage.removeItem(TOKEN_KEY),
}

export class ApiError extends Error {
  constructor(status, codigo, mensaje, detalles = []) {
    super(mensaje)
    this.status = status
    this.codigo = codigo
    this.detalles = detalles || []
  }
}

const MSG_RED = 'No pudimos conectarnos con el sistema. Revisa tu conexión a internet e inténtalo de nuevo.'

function buildUrl(path, params) {
  const url = new URL(API_URL + path)
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, v)
    })
  }
  return url
}

async function raw(path, { method = 'GET', params, body, headers = {} } = {}) {
  const h = { ...headers }
  const token = tokenStore.get()
  if (token) h.Authorization = `Bearer ${token}`
  let payload = body
  if (body !== undefined && !(body instanceof FormData)) {
    h['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }
  let res
  try {
    res = await fetch(buildUrl(path, params), { method, headers: h, body: payload })
  } catch {
    throw new ApiError(0, 'SIN_CONEXION', MSG_RED)
  }
  const renovado = res.headers.get('X-Renewed-Token')
  if (renovado) tokenStore.set(renovado)
  if (res.status === 401 && token) {
    window.dispatchEvent(new CustomEvent('sdj:sesion-expirada'))
  }
  return res
}

async function leerError(res) {
  try {
    const json = await res.json()
    if (json?.error) return new ApiError(res.status, json.error.codigo, json.error.mensaje, json.error.detalles)
  } catch { /* cuerpo vacío o no JSON */ }
  return new ApiError(res.status, 'ERROR', 'Ocurrió un error inesperado en nuestro sistema. Por favor, inténtalo más tarde.')
}

/** Devuelve { data, meta }. */
export async function request(path, opts) {
  const res = await raw(path, opts)
  if (!res.ok) throw await leerError(res)
  if (res.status === 204) return { data: null, meta: {} }
  const json = await res.json()
  return { data: json.data ?? null, meta: json.meta ?? {} }
}

export const api = {
  get: (p, params) => request(p, { params }).then((r) => r.data),
  page: (p, params) => request(p, { params }),
  post: (p, body) => request(p, { method: 'POST', body }).then((r) => r.data),
  patch: (p, body) => request(p, { method: 'PATCH', body }).then((r) => r.data),
}

function nombreDesdeCabecera(cd, defecto) {
  if (!cd) return defecto
  const utf = /filename\*=UTF-8''([^;]+)/i.exec(cd)
  if (utf) return decodeURIComponent(utf[1])
  const simple = /filename="?([^";]+)"?/i.exec(cd)
  return simple ? simple[1] : defecto
}

/** Descarga un archivo protegido (PDF, XLSX) y lo guarda o lo abre en otra pestaña. */
export async function descargar(path, { params, nombre = 'archivo', abrir = false } = {}) {
  const res = await raw(path, { params })
  if (!res.ok) throw await leerError(res)
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  if (abrir) {
    window.open(url, '_blank', 'noopener')
  } else {
    const a = document.createElement('a')
    a.href = url
    a.download = nombreDesdeCabecera(res.headers.get('Content-Disposition'), nombre)
    document.body.appendChild(a)
    a.click()
    a.remove()
  }
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
