# FieldFlow — frontend (PWA)

PWA Next.js del MVP de FieldFlow. La autenticación y las guardas por rol ya están implementadas; el resto de las pantallas Must y la capa mock se implementan en los changes de OpenSpec (`../openspec/changes/`). El backend lo desarrolla otro integrante en **Java**; la UI hablará siempre con `/api/v1`, así que el cambio de mock a backend real es solo configuración.

## Requisitos

- Node.js 20.9 o superior.
- npm ( el scaffold se generó con `npm`).

## Puesta en marcha

```bash
cd web
npm install
npm run dev
```

Abrir <http://localhost:3000>. La página inicial muestra el estado del entorno y los changes pendientes.

## Scripts

| Script | Comando | Uso |
|---|---|---|
| `dev` | `npm run dev` | Servidor de desarrollo |
| `build` | `npm run build` | Build de producción |
| `start` | `npm run start` | Servir el build |
| `lint` | `npm run lint` | ESLint |
| `typecheck` | `npm run typecheck` | `tsc --noEmit` |
| `test` | `npm test` | Pruebas (sin suites aún) |

## Variables de entorno

Copiar `.env.example` a `.env.local` y ajustar:

| Variable | Default | Descripción |
|---|---|---|
| `API_MODE` | `mock` | `mock` lee `../contract/seed.json`; `remote` apunta al backend Java |
| `API_BASE_URL` | `http://localhost:8080` | Base URL del backend Java cuando `API_MODE=remote` |
| `FF_SESSION_SECRET` | `cambiar-en-local` | Secreto para firmar la cookie httpOnly `fieldflow_session` en modo `mock` (la sesión se firma en la PWA). En `remote` la sesión la emite el backend Java. |

> En `mock`, `FF_SESSION_SECRET` es obligatorio para crear la sesión de login.

## Auth demo (modo mock)

Usuarios de `contract/seed.json` (password: `FieldFlow123!`):

- Admin: `admin@fieldflow.demo` → `/admin/login` (redirige a `/admin`)
- Técnico: `carlos.tecnico@fieldflow.demo` → `/login` (redirige a `/tecnico`)
- Técnico: `andrea.tecnico@fieldflow.demo` → `/login`

Flujo:
1. Configura `.env.local` con `API_MODE=mock` y un `FF_SESSION_SECRET`.
2. `npm run dev` y abre `http://localhost:3000/login` (técnico) o `http://localhost:3000/admin/login` (admin).
3. Al iniciar sesión se crea la cookie httpOnly `fieldflow_session` (sin tokens en `localStorage`).
4. `POST /api/v1/auth/logout` (o botón "Cerrar sesión") invalida la cookie.

## Estructura

```text
app/
  layout.tsx                Root layout (tokens y metadata)
  globals.css               Tokens de design/fieldflow.pen
  page.tsx                  Pantalla de estado del entorno
  login/page.tsx            Login técnico (T1, ruta pública)
  admin/login/page.tsx      Login admin (A1, ruta pública)
  tecnico/                  Shell mobile-first + guarda de rol tecnico
  admin/(panel)/            Shell desktop-first + guarda de rol admin
  api/v1/auth/              login, logout y me (cookie httpOnly)
  api/v1/health/            Health del adaptador mock
  _components/              LoginForm, LogoutButton
lib/
  auth/session.ts           Firma/lectura de la cookie fieldflow_session
  api/                      Configuración API_MODE y carga de seed.json
```

Las pantallas de OTs de `/tecnico` y `/admin` son placeholders hasta implementar `feat-ots-tecnico` y `feat-admin-ots`.

## Diseño

Los colores y tipografías vienen de `design/fieldflow.pen` y están traducidos a `@theme` en `app/globals.css` con el prefijo `ff-` (por ejemplo `bg-ff-surface`, `text-ff-text-muted`, `border-ff-border`). La fuente de verdad visual es el `.pen`; los textos de los mockups se sustituyen por los datos de `contract/seed.json`.

## Siguiente trabajo (OpenSpec)

| Change | Pantallas / capacidad |
|---|---|
| `feat-foundations` | `GET /api/v1/health` y adaptador mock |
| `feat-auth` | Login técnico (T1) y admin (A1), sesión por cookie |
| `feat-ots-tecnico` | Mis OTs (T2) y detalle (T3) |
| `feat-ejecucion-conformidad` | Ejecución (T4) y conformidad (T5) |
| `feat-offline-sync` | Sincronización (T6), solo indicadores en la demo |
| `feat-admin-ots` | Gestión (A2) y detalle admin (A3) |

Antes de cerrar cualquier change: `openspec validate <change> --strict`.
