# Tasks: feat-auth

## 1. Setup & config
- [ ] 1.1 Configurar variables de entorno Supabase (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, etc.) y documentar en README
- [ ] 1.2 Instalar/configurar `@supabase/ssr` en `web/`

## 2. Implementación
- [ ] 2.1 Implementar clients (browser/server) y utilidades de sesión
- [ ] 2.2 Implementar `middleware.ts` (refresh + protección por rol)
- [ ] 2.3 Implementar página/login flujo (UI) y handlers según contrato (`/auth/login`, `/auth/logout`, `/auth/me`)
- [ ] 2.4 Implementar guardas en layouts `(tecnico)` y `(admin)`

## 3. Validación
- [ ] 3.1 Probar login técnico y admin con usuarios demo del seed
- [ ] 3.2 Verificar redirecciones y bloqueo cruzado de roles
- [ ] 3.3 Verificar logout y comportamiento sin sesión
- [ ] 3.4 Ejecutar `openspec validate feat-auth --strict` (si el change está completo)