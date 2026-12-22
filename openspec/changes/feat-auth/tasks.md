# Tasks: feat-auth

## 1. Setup & config
- [x] 1.1 Documentar variables de entorno de sesión (`FF_SESSION_SECRET`) en `web/README.md`
- [x] 1.2 Implementar helper de firma/lectura de cookie httpOnly con `next/headers`

## 2. Implementación
- [x] 2.1 Implementar `/auth/login` validando credenciales del seed y devolviendo el perfil con rol
- [x] 2.2 Implementar `/auth/logout` y `/auth/me`
- [x] 2.3 Implementar pantallas T1 (técnico) y A1 (admin) con error inline y redirección por rol
- [x] 2.4 Implementar guardas en layouts `(tecnico)` y `(admin)`

## 3. Validación
- [x] 3.1 Probar login técnico y admin con usuarios demo del seed
- [x] 3.2 Verificar redirecciones y bloqueo cruzado de roles
- [x] 3.3 Verificar logout y comportamiento sin sesión
- [x] 3.4 Ejecutar `openspec validate feat-auth --strict`
