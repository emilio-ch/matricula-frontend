# Frontend – Sistema de Matrícula I.E.P. Santo Domingo de Jicamarca

React 18 · Vite · Tailwind CSS 4 · React Router. Consume la API REST de
[`matricula-backend`](https://github.com/XxemicoxX/matricula-backend) (`/api/v1`).

## Puesta en marcha

```bash
npm install
cp .env.example .env      # revisa VITE_API_URL
npm run dev               # http://localhost:5173
```

El backend debe estar corriendo en `http://localhost:8080` con el perfil `dev`
(su CORS ya permite `http://localhost:5173`).

| Variable | Uso |
|---|---|
| `VITE_API_URL` | URL base de la API, p. ej. `http://localhost:8080/api/v1` |
| `VITE_PERIODO` | Periodo vigente; debe coincidir con `app.periodo-actual` del backend |
| `VITE_DEMO_LOGIN` | Selector de usuarios del CUBICOL simulado. Si no se define, aparece con `npm run dev` y no en el build de producción. `false` lo oculta siempre |
| `VITE_SECRETARIA_TELEFONO` | Número que ve el apoderado en "¿Necesitas ayuda?" (p. ej. `(01) 123-4567`) |
| `VITE_SECRETARIA_WHATSAPP` | Opcional. Solo dígitos con código de país (`51987654321`); agrega el botón de WhatsApp |
| `VITE_SECRETARIA_HORARIO` | Opcional. Horario de atención que se muestra debajo del número |

Para producción: `npm run build` y servir `dist/` con redirección de todas las rutas a `index.html`.

## Inicio de sesión (CU-1, RN-05)

1. `GET /auth/sso/inicio` devuelve `urlAutorizacion`.
2. Si es una URL absoluta (CUBICOL real) el navegador va allá; CUBICOL debe volver a `/auth/callback?code=…&state=…`.
   Si es relativa (CUBICOL simulado) el frontend pasa directo a `/auth/callback`.
3. `/auth/callback` verifica el `state` y llama a `POST /auth/sso/callback`.

El token se guarda en `sessionStorage` (se borra al cerrar la pestaña) y se reemplaza con el que llega en
`X-Renewed-Token`. Tras 13 minutos sin actividad aparece un aviso y a los 15 se cierra la sesión llamando a
`POST /auth/logout`. Cualquier 401 devuelve al inicio de sesión.

## Casos para probar (con `02_datos_demo.sql`)

| Usuario de prueba | Qué muestra |
|---|---|
| `apoderado1` (Lucía) | Flujo completo: Valentina, 1er grado. La sección C tiene aforo 1 para probar RN-03 |
| `apoderado2` (Carlos) | Mateo tiene deuda del año anterior: la matrícula se bloquea en el paso 1 (RN-01) |
| `apoderado3` (Rosa) | Sebastián es no regular: se pide registrar un caso excepcional (RN-10) |
| `apoderado4` (Pedro) | Camila queda observada por el MINEDU (RN-06) |
| `secretaria` | Panel de aforo, solicitudes, secciones (solo consulta) y estudiantes |
| `tesoreria` | Panel de aforo, pago manual con voucher adjunto y estudiantes |
| `subdirector` | Panel de aforo, secciones, reportes y auditoría |

## Pantallas

**Apoderado**
- Inicio: estudiante, estado financiero (CU-3), avance de la matrícula.
- Matrícula: verificación de deudas y MINEDU (RN-01, RN-06, RN-10) → datos y contacto (CU-2, CU-4) →
  sección con vacantes (CU-6, CU-8) → código de pago con plazo de 48 h (CU-9 a CU-11). La página consulta cada
  20 s si el banco confirmó el pago y entonces habilita la constancia PDF (CU-12).
- Mis datos: contacto y solicitud de corrección de datos fijos con sustento (CU-5, RN-04).
- Mis solicitudes: casos excepcionales y seguimiento de trámites (CU-26, CU-27).
- Mis documentos: constancias e historial de reservas.
- Notificaciones (campana).

**Personal**: el menú de cada rol está en `src/lib/accesos.js`. Una opción aparece solo si está en el menú del rol
**y** el usuario tiene el permiso que devuelve `/auth/sesion` (el backend vuelve a validarlo en cada llamada).
- Panel de aforo (CU-20) · Secciones: crear, aforo, cerrar/reabrir (CU-22 a CU-24)
- Solicitudes: bandeja de Secretaría, documentos y resolución (CU-18, CU-19)
- Pago manual con foto o PDF del voucher (CU-17) · Estudiantes · Reportes con exportación a Excel (CU-21) · Auditoría

## Estado de las secciones

- **Abierta**: tiene vacantes y recibe reservas.
- **Abierta · sin vacantes**: la última vacante está reservada y el pago aún no se confirma. No recibe nuevas
  matrículas; si la reserva vence sin pago, la vacante se libera sola.
- **Cerrada**: la cerró la Subdirección o se confirmó el pago de la última vacante (cierre automático del backend).

## Estructura

```
src/
  api/        client.js (sobre data/meta/error, token, descargas) · servicios.js (un módulo por servicio)
  auth/       SesionContext.jsx (SSO, inactividad, permisos)
  components/ ui.jsx (botones, campos, modal, tabla…), estudiante.jsx, solicitudes.jsx
  layout/     Portal.jsx (menú lateral por rol, barra superior, notificaciones)
  lib/        formato.js (soles, fechas en hora de Lima, etiquetas) · progreso.js · EstudiantesContext.jsx
  pages/      Ingreso.jsx · apoderado/* · admin/*
```

## Diseño

Paleta del prototipo (verde bosque `#1f4034`, verde de acción `#2f5c4a`, salvia `#eff2e7`, fondo `#f6f8f6`),
Newsreader para títulos y Figtree para el texto. Ajustes pensados para apoderados adultos: texto base de 17 px,
contraste AA, botones de al menos 44 px de alto, mensajes de error en lenguaje claro, foco visible por teclado
y diseño adaptable a celular.
