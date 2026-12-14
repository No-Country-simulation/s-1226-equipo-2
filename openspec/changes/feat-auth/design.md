# Design: feat-auth

## Context
- Fuente de verdad: `contract/openapi.yaml`, `Decisiones-MVP.md` (D5, D16, D17), `openspec/changes/mvp-v1/design.md`.
- Stack: Next.js 16 App Router, `@supabase/ssr`, middleware para refresh y control de acceso.

## Decisions
- Sesión en cookies httpOnly; refresh en `middleware.ts`.
- Roles desde perfil/claims definidos por backend (`admin` | `tecnico`).
- UI no accede directo a Postgres; usa `/api/v1` o capa server que respete contrato (según implementación elegida), manteniendo consistencia con adaptadores mock/supabase.

## UI/Routes (previsto)
- Ruta pública: `/login` (o equivalente en `(auth)`).
- Protecciones:
  - `(tecnico)/*` solo rol `tecnico`.
  - `(admin)/*` solo rol `admin`.
- Redirecciones claras en caso de sesión inválida o rol incorrecto.

## Error handling
- Credenciales inválidas: mensaje claro, sin revelar detalles sensibles.
- Sesión expirada: refresco automático cuando sea posible; si falla, redirigir a login.

## Risks
- Desalineación entre roles en DB y guardas de UI → validar con seed/demo users.
- Configuración incorrecta de cookies en despliegue (Vercel) → documentar env vars.