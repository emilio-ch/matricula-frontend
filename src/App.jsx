import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { useSesion } from './auth/SesionContext'
import { Cargando, Vacio } from './components/ui'
import { Portal } from './layout/Portal'
import { menuPara, puedeEntrar } from './lib/accesos'
import { EstudiantesProvider } from './lib/EstudiantesContext'
import { Ingreso, RetornoSso } from './pages/Ingreso'
import Inicio from './pages/apoderado/Inicio'
import Matricula from './pages/apoderado/Matricula'
import MisDatos from './pages/apoderado/MisDatos'
import MisSolicitudes from './pages/apoderado/MisSolicitudes'
import MisDocumentos from './pages/apoderado/MisDocumentos'
import PanelAforo from './pages/admin/PanelAforo'
import Secciones from './pages/admin/Secciones'
import BandejaSolicitudes from './pages/admin/BandejaSolicitudes'
import PagoManual from './pages/admin/PagoManual'
import Estudiantes from './pages/admin/Estudiantes'
import Reportes from './pages/admin/Reportes'
import Auditoria from './pages/admin/Auditoria'
import { ShieldAlert } from 'lucide-react'

function RequiereSesion() {
  const { usuario, cargando } = useSesion()
  if (cargando) return <Cargando texto="Recuperando tu sesión…" className="justify-center" />
  if (!usuario) return <Navigate to="/ingreso" replace />
  return <Portal />
}

function SoloApoderado() {
  const sesion = useSesion()
  if (!sesion.esApoderado) {
    const primero = menuPara(sesion)[0]
    return primero ? <Navigate to={primero.a} replace /> : <SinAcceso />
  }
  return (
    <EstudiantesProvider>
      <Outlet />
    </EstudiantesProvider>
  )
}

/** La ruta debe estar en el menú del rol (y el usuario tener el permiso). */
function ConAcceso({ ruta }) {
  const sesion = useSesion()
  return puedeEntrar(sesion, ruta) ? <Outlet /> : <SinAcceso />
}

function SinAcceso() {
  return (
    <Vacio icono={ShieldAlert} titulo="No tienes acceso a esta opción">
      Tu rol no incluye este permiso. Si crees que es un error, comunícate con la Subdirección.
    </Vacio>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/ingreso" element={<Ingreso />} />
      <Route path="/auth/callback" element={<RetornoSso />} />
      <Route element={<RequiereSesion />}>
        <Route element={<SoloApoderado />}>
          <Route index element={<Inicio />} />
          <Route path="matricula" element={<Matricula />} />
          <Route path="mis-datos" element={<MisDatos />} />
          <Route path="solicitudes" element={<MisSolicitudes />} />
          <Route path="documentos" element={<MisDocumentos />} />
        </Route>
        <Route path="admin">
          <Route element={<ConAcceso ruta="/admin" />}>
            <Route index element={<PanelAforo />} />
          </Route>
          <Route element={<ConAcceso ruta="/admin/secciones" />}>
            <Route path="secciones" element={<Secciones />} />
          </Route>
          <Route element={<ConAcceso ruta="/admin/solicitudes" />}>
            <Route path="solicitudes" element={<BandejaSolicitudes />} />
          </Route>
          <Route element={<ConAcceso ruta="/admin/pagos" />}>
            <Route path="pagos" element={<PagoManual />} />
          </Route>
          <Route element={<ConAcceso ruta="/admin/estudiantes" />}>
            <Route path="estudiantes" element={<Estudiantes />} />
          </Route>
          <Route element={<ConAcceso ruta="/admin/reportes" />}>
            <Route path="reportes" element={<Reportes />} />
          </Route>
          <Route element={<ConAcceso ruta="/admin/auditoria" />}>
            <Route path="auditoria" element={<Auditoria />} />
          </Route>
        </Route>
        <Route path="*" element={<Vacio titulo="Página no encontrada">Revisa la dirección o vuelve al inicio desde el menú.</Vacio>} />
      </Route>
    </Routes>
  )
}
