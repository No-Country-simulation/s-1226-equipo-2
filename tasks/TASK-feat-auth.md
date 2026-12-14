# Tarea: feat-auth (Asignable)

## Asignado a
- Nombre/handle: ____________________
- Fecha inicio: ____________________
- Fecha objetivo: ___________________

## Objetivo
Implementar autenticación y control de acceso por rol (`admin` | `tecnico`) para la PWA FieldFlow, usando Supabase Auth con cookies httpOnly (`@supabase/ssr`) y guardas en rutas/layouts.

## Change OpenSpec
- `openspec/changes/feat-auth/`
  - `proposal.md`, `design.md`, `tasks.md`
  - `specs/auth/spec.md`

## Referencias obligatorias
- `README.md` (sección “Trabajo en equipo con OpenSpec”)
- `Decisiones-MVP.md` (D1, D4, D5, D16, D17)
- `contract/openapi.yaml` (endpoints auth)
- `openspec/changes/mvp-v1/design.md` (contexto global)

## Alcance (resumen)
- Login/logout y sesión actual según contrato.
- Middleware + refresh de sesión.
- Guardas por rol en `(auth)`, `(tecnico)`, `(admin)`.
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
- [ ] Login técnico redirige a experiencia técnico; login admin a admin.
- [ ] Rutas protegidas bloquean acceso cruzado según política definida.
- [ ] Sesión manejada por cookies httpOnly (verificado en devtools/comportamiento).
- [ ] Logout invalida sesión y redirige a login.
- [ ] `openspec validate feat-auth --strict` pasa (cuando el change esté completo/actualizado).

## Notas / bloqueos
- (Completar durante la tarea)