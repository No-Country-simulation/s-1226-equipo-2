# Change: feat-auth

## Why
La aplicación requiere acceso seguro con roles (`admin` | `tecnico`) para habilitar todas las demás features. Esta feature establece el flujo de autenticación y guardas de rutas/layouts según el contrato y decisiones (D5, D16).

## What Changes
- Implementar login/logout y sesión actual usando Supabase Auth con cookies httpOnly vía `@supabase/ssr`.
- Proteger rutas `(auth)`, `(tecnico)`, `(admin)` con middleware y guardas por rol.
- Integrar endpoints/handlers alineados a `contract/openapi.yaml` (`/auth/login`, `/auth/logout`, `/auth/me` o equivalentes definidos).

## Impact
- Affected specs: `auth`
- Affected code (previsto): `web/` (middleware, layouts, páginas de login, clients Supabase), `web/app/api/v1/auth/*` (si aplica según contrato), helpers de sesión/rol.
- Dependencias: `contract/openapi.yaml`, `Decisiones-MVP.md` (D1, D4, D5, D16, D17), Supabase Auth configurado (demo).

## Out of Scope
- Flujos de recuperación de contraseña, registro público, SSO (no están en MVP).
- Permisos finos más allá de rol `admin`/`tecnico`.

## Acceptance (resumen)
- Login exitoso por rol redirige a experiencia correspondiente.
- Sesión persistente por cookies httpOnly (sin tokens en `localStorage`).
- Rutas protegidas y redirecciones correctas por rol.
- Logout invalida sesión.