# Tarea: feat-auth (Asignable)

## Asignado a
- Nombre/handle: ____________________
- Fecha inicio: ____________________
- Fecha objetivo: ___________________

## Objetivo
Implementar autenticación y control de acceso por rol (`admin` | `tecnico`) para la PWA FieldFlow, usando cookies httpOnly firmadas por la PWA en modo `mock` (credenciales del seed) y guardas en layouts. En `API_MODE=remote` la sesión la emite el backend Java (ADR-0006).

## Change OpenSpec
- `openspec/changes/feat-auth/`
  - `proposal.md`, `design.md`, `tasks.md`
  - `specs/auth/spec.md`

## Referencias obligatorias
- `README.md` (sección “Trabajo en equipo con OpenSpec”)
- `Decisiones-MVP.md` (D1, D4, D5, D16, D17)
- `contract/openapi.yaml` (endpoints auth)
- `openspec/changes/archive/2026-12-29-mvp-v1/design.md` (contexto global)

## Alcance (resumen)
- Login/logout y sesión actual según contrato.
- Cookie httpOnly firmada (`FF_SESSION_SECRET`) y `/auth/me`.
- Guardas por rol en `(tecnico)` y `(admin)`; login técnico (T1) y admin (A1).
- Sin tokens en `localStorage`.

## Fuera de alcance
- Registro público, recuperación de contraseña, SSO.
- Permisos finos adicionales fuera de `admin`/`tecnico`.

## Entregables esperados
- Flujo login funcional para rol técnico y admin.
- Protección de rutas y redirecciones correctas.
- Logout funcional.
- Documentación breve en `README.md` o sección de `web/` si aplica (env vars, cómo probar).

## Definición de hecho (DoD)
- [x] Login técnico redirige a experiencia técnico; login admin a admin.
- [x] Rutas protegidas bloquean acceso cruzado según política definida.
- [x] Sesión manejada por cookies httpOnly (verificado en devtools/comportamiento).
- [x] Logout invalida sesión y redirige a login.
- [x] `openspec validate feat-auth --strict` pasa (cuando el change esté completo/actualizado).

## Notas / bloqueos
- Cerrado 2026-12-23: login verificado manualmente en local con usuarios demo del seed; `typecheck`, `lint` y `openspec validate feat-auth --strict` en verde.
- En `API_MODE=remote` los handlers devuelven `501 remote_no_implementado` hasta integrar la sesión emitida por el backend Java (fuera de alcance de esta feature).
