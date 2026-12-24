# Change: feat-auth

## Why
La aplicación requiere acceso con roles (`admin` | `tecnico`) para habilitar todas las demás features. Esta feature establece el flujo de autenticación y guardas de rutas/layouts según el contrato y decisiones (D5, D16). En la demo la sesión se simula desde el seed; el backend Java podrá emitir la suya al integrar `API_MODE=remote`.

## What Changes
- Implementar login/logout y sesión actual con cookies httpOnly firmadas por la PWA en modo `mock` (sin Supabase Auth ni `@supabase/ssr`).
- Proteger rutas `(tecnico)` y `(admin)` con guardas por rol en layouts.
- Integrar handlers alineados a `contract/openapi.yaml` (`/auth/login`, `/auth/logout`, `/auth/me`).

## Impact
- Affected specs: `auth`
- Affected code (previsto): `web/app/(auth)/*`, `web/app/api/v1/auth/*`, helpers de sesión/rol.
- Dependencias: `contract/openapi.yaml`, `contract/seed.json`, `Decisiones-MVP.md` (D1, D4, D5, D16, D17), ADR-0006.

## Out of Scope
- Recuperación de contraseña, registro público, SSO, refresh con proveedor externo.
- Permisos finos más allá de rol `admin`/`tecnico`.

## Acceptance (resumen)
- Login técnico (T1) y admin (A1) redirigen a la experiencia correspondiente.
- Sesión persistente por cookies httpOnly (sin tokens en `localStorage`).
- Rutas protegidas y redirecciones correctas por rol.
- Logout invalida sesión.
