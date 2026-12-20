# ADR-0002 — Auth con Supabase Auth y dos roles

- **Estado:** aceptada; **no vigente en la entrega demo** (ver ADR-0006)
- **Fecha:** 2026-12-12
- **Decisión relacionada:** D5, D13, D16

> Nota (2026-12-19): en la demo con mocks no se usa Supabase Auth. La sesión se
> simula con una cookie httpOnly firmada por la PWA a partir de los usuarios de
> `contract/seed.json`; el backend Java podrá emitir su propia sesión al integrar
> `API_MODE=remote`. Se conservan las guardas por rol y la prohibición de tokens en
> `localStorage`.

## Contexto

Se necesita login para técnicos (PWA en móvil) y admin (PWA en desktop), con
permisos distintos, sin construir un servicio de identidad propio. La PWA corre
en el navegador, por lo que guardar tokens en almacenamiento accesible por JS
añade superficie de ataque.

## Decisión

- **Supabase Auth** con email/password.
- Rol en `public.perfil.rol`: `admin` | `tecnico`.
- Sesión en **cookies httpOnly** gestionadas con `@supabase/ssr`:
  - `createBrowserClient()` en el navegador.
  - `createServerClient()` en Server Components y Route Handlers.
  - `middleware.ts` refresca la sesión en cada request y aplica guardas por rol.
- El contrato **no expone tokens** al cliente: `POST /auth/login` abre la sesión
  por cookie y devuelve el perfil. Se añaden `POST /auth/logout` y `GET /auth/me`.
- RLS por rol: el técnico solo ve sus OTs asignadas; el admin ve todo.
- Una sola app con rutas por rol: el técnico usa el layout móvil; el admin, el
  layout desktop.

## Consecuencias

- El mock emite la misma forma de sesión (cookie de desarrollo) para probar la
  PWA sin Supabase.
- No hay tokens en `localStorage` ni en `sessionStorage`.
- No hay roles granulares ni supervisores en el MVP.
- Migrar del mock a Supabase Auth solo cambia el adaptador de la capa `/api/v1`.
- El service worker **nunca** cachea HTML autenticado ni respuestas de API; los
  datos offline viven en IndexedDB segmentados por usuario y se limpian al logout.
