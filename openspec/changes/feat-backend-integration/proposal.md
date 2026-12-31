# Change: feat-backend-integration

## Why
El frontend Next.js (`web/`) ya implementa las pantallas del MVP y consume `/api/v1` same-origin, pero hoy opera solo en `API_MODE=mock` (lee `contract/seed.json` y firma una cookie local). El backend Java (Spring Boot, `context-path: /api/v1`, sesión `fieldflow_session`) ya existe y la smoke suite de Bruno (`api/smoke/`) pasa contra él. Falta conectar ambos sistemas para que la PWA funcione contra el backend real sin romper el modo mock.

Issue: https://github.com/No-Country-simulation/s-1226-equipo-2/issues/27

## What Changes
- Habilitar `API_MODE=remote` + `API_BASE_URL` para enrutar la PWA al backend Java real, manteniendo `API_MODE=mock` funcional.
- Definir una convención de URL consistente: `API_BASE_URL` como origen del backend (ej. `http://localhost:8080`) y proxy hacia `${API_BASE_URL}/api/v1/...` (normalizando si la base ya incluye `/api/v1`), alineada con `backend/src/main/resources/application.yml` y `api/environments/local.bru`.
- Implementar modo remoto en auth: proxy de `POST /api/v1/auth/login`, `POST /api/v1/auth/logout`, `GET /api/v1/auth/me` hacia Java, reenviando `Cookie`/`Set-Cookie` del backend al navegador. En remoto NO se firma cookie HMAC local.
- Hacer la resolución de sesión/rol compatible con remoto: `getSessionPerfil()` y guardas de layout (`web/app/tecnico/layout.tsx`, `web/app/admin/(panel)/layout.tsx`) deben resolver el perfil vía backend (`/auth/me`) cuando `API_MODE=remote`; en mock se conserva la cookie firmada con `FF_SESSION_SECRET`.
- Agregar una capa de proxy server-side reutilizable que reenvíe método, path+query, headers relevantes (`Cookie`, `Content-Type`, `Accept`, `Idempotency-Key`) y body (JSON y multipart), preservando status/body/headers de respuesta.
- Conectar route handlers en modo remoto: `health`, `me/ots`, `ots` (listar/crear), `ots/[id]`, `ots/[id]/transiciones`, `equipos/[id]/historial`, `ejecuciones/[ejecucionId]/evidencias` (multipart), `ejecuciones/[ejecucionId]/conformidad`, `sync/*`.
- Preservar el shape de error del contrato (`codigo`, `mensaje`, `estado_actual`) y el manejo de 401/403/404/409 esperado por el frontend (`ApiHttpError`/`ApiConflictError`).

## Impact
- Affected specs: `backend-integration` (nueva).
- Affected code (previsto): `web/lib/api/config.ts`, `web/lib/api/mode-guard.ts`, `web/lib/auth/session.ts`, `web/app/api/v1/auth/*`, `web/app/api/v1/**/route.ts`, helpers de proxy remoto bajo `web/lib/api/`.
- Referencias: `contract/openapi.yaml`, `api/smoke/*`, `api/environments/local.bru`, `backend/src/main/resources/application.yml`, `web/README.md`, `Decisiones-MVP.md` (D1, D5, D16, D17).

## Out of Scope
- Cambios de producto/UX, nuevas pantallas o nuevas reglas de negocio.
- CORS para llamadas directas del navegador al backend (se usa BFF/proxy same-origin).
- Reemplazar Supabase/offline real; la sync sigue según el comportamiento actual del contrato/mock.
- Cambios en el contrato OpenAPI salvo que se detecte una incompatibilidad real (coordinar antes).

## Acceptance (resumen)
- Con `API_MODE=remote`, `API_BASE_URL` apuntando al backend y stack levantado, login admin/técnico funciona y la sesión `fieldflow_session` es la emitida por Java.
- `GET /api/v1/auth/me` refleja la sesión real; guardas por rol redirigen correctamente en rutas `tecnico` y `admin`.
- Flujos OT (listar/detalle/transición), ejecución, evidencia multipart y conformidad funcionan contra el backend real.
- `API_MODE=mock` mantiene su comportamiento actual (seed + cookie local).
- Smoke Bruno (`cd api && bru run --env local`) sigue en verde; `npm run typecheck` y `npm run test` en `web/` pasan.
