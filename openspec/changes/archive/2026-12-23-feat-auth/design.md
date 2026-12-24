# Design: feat-auth

## Context
- Fuente de verdad: `contract/openapi.yaml` 0.2.1, `Decisiones-MVP.md` (D5, D16, D17), `openspec/changes/mvp-v1/design.md`, ADR-0006.
- Stack: Next.js 16 App Router, cookies httpOnly (`next/headers`), guardas en layouts. Sin `@supabase/ssr`.

## Decisions
- Sesión en cookie httpOnly `fieldflow_session`, firmada con `FF_SESSION_SECRET` en modo `mock`; el backend Java la emite en modo `remote`.
- Roles desde el perfil del seed (`admin` | `tecnico`); la UI no calcula permisos finos.
- La UI usa `/api/v1` y no accede a datos directamente; mantiene consistencia con los adaptadores `mock`/`remote`.
- No hay refresh automático en la demo: la expiración redirige a login.

## UI/Routes (previsto)
- Rutas públicas: `(auth)/login` (técnico) y `(auth)/admin/login` (admin).
- Protecciones: `(tecnico)/*` solo rol `tecnico`; `(admin)/*` solo rol `admin`.
- Redirecciones claras en caso de sesión inválida o rol incorrecto.

## Error handling
- Credenciales inválidas: mensaje claro, sin revelar detalles sensibles.
- Sesión expirada o rol incorrecto: redirección a la pantalla de login correspondiente.

## Risks
- Desalineación entre roles del seed y guardas de UI → validar con los usuarios demo.
- Configuración incorrecta de cookies en despliegue → documentar variables de entorno.
