import {
  BookOpenCheck, ClipboardList, FileText, Gauge, Home, LayoutGrid, Receipt, ScrollText, Search, UserRound, Users,
} from 'lucide-react'
import { PERIODO } from './formato'

/** Opciones del personal. Cada una exige uno de sus permisos (lo valida también el backend). */
const OPCIONES = {
  panel: { a: '/admin', texto: 'Panel de aforo', icono: Gauge, fin: true, permisos: ['CONSULTAR_DASHBOARD'] },
  solicitudes: { a: '/admin/solicitudes', texto: 'Solicitudes', icono: ClipboardList, permisos: ['GESTIONAR_SOLICITUDES', 'GESTIONAR_EXCEPCIONES'] },
  secciones: { a: '/admin/secciones', texto: 'Secciones', icono: LayoutGrid, permisos: ['CONSULTAR_SECCIONES', 'GESTIONAR_SECCIONES'] },
  pagos: { a: '/admin/pagos', texto: 'Pago manual', icono: Receipt, permisos: ['REGISTRAR_PAGO_MANUAL'] },
  estudiantes: { a: '/admin/estudiantes', texto: 'Estudiantes', icono: Users, permisos: ['CONSULTAR_ESTUDIANTE'] },
  reportes: { a: '/admin/reportes', texto: 'Reportes', icono: ScrollText, permisos: ['GENERAR_REPORTES'] },
  auditoria: { a: '/admin/auditoria', texto: 'Auditoría', icono: Search, permisos: ['CONSULTAR_AUDITORIA'] },
}

/** Qué ve cada rol del personal, en este orden. */
const MENU_POR_ROL = {
  SUBDIRECTOR: ['panel', 'secciones', 'reportes', 'auditoria'],
  SECRETARIA: ['panel', 'solicitudes', 'secciones', 'estudiantes'],
  TESORERIA: ['panel', 'pagos', 'estudiantes'],
}

const MENU_APODERADO = [
  { a: '/', texto: 'Inicio', icono: Home, fin: true },
  { a: '/matricula', texto: `Matrícula ${PERIODO}`, icono: BookOpenCheck },
  { a: '/solicitudes', texto: 'Mis solicitudes', icono: ClipboardList },
  { a: '/documentos', texto: 'Mis documentos', icono: FileText },
  { a: '/mis-datos', texto: 'Mis datos', icono: UserRound },
]

export function menuPara(sesion) {
  if (sesion.esApoderado) return MENU_APODERADO
  return (MENU_POR_ROL[sesion.usuario?.rol] || [])
    .map((k) => OPCIONES[k])
    .filter((o) => sesion.puede(...o.permisos))
}

/** true si la ruta del personal está en el menú del rol y el usuario tiene el permiso. */
export function puedeEntrar(sesion, ruta) {
  return menuPara(sesion).some((o) => o.a === ruta)
}
