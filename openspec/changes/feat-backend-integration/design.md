# Design: feat-backend-integration

## Context
- Backend Java: Spring Boot, `server.servlet.context-path=/api/v1`, cookie de sesión `fieldflow_session` (HttpOnly, SameSite=Lax, path `/`). Endpoints de auth: `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`. La smoke suite Bruno (`api/smoke/`) valida el contrato contra `http://localhost:8080/api/v1`.
- Frontend: Next.js 16 App Router (`web/`). El cliente (`web/lib/api/ots-tecnico-client.ts`) usa `API_V1_BASE = "/api/v1"` (same-origin). Existen route handlers en `web/app/api/v1/**` que hoy resuelven en modo mock.
- Mock actual: auth/OTs leen `contract/seed.json`; la sesión se firma localmente en `web/lib/auth/session.ts` (`FF_SESSION_SECRET`, HMAC) y las guardas/layouts consumen `getSessionPerfil()`.
- Contrato fuente de verdad: `contract/openapi.yaml`.

## Goals
- Conectar la PWA al backend Java real con un cambio de configuración (`API_MODE=remote`).
- Preservar el modo mock.
- No exponer tokens en almacenamiento web inseguro; mantener cookie httpOnly.
- Minimizar cambios en UI: la UI sigue hablando con `/api/v1` same-origin.

## Non-Goals
- Llamadas directas browser->Java (cross-origin) como camino principal.
- Cambios de modelo de datos/negocio o de UX.
- Reemplazo de la estrategia offline/sync del MVP.

## Decisions

### 1) BFF/proxy same-origin
- El navegador sigue llamando a `/api/v1` en el origen de Next.
- Los route handlers de Next, en `remote`, reenvían la request al backend Java.
- Base de upstream: `API_BASE_URL` (origen, ej. `http://localhost:8080`). El path upstream se construye como `${origin}/api/v1${ruta}`. Se normaliza para tolerar una `API_BASE_URL` que ya termine en `/api/v1` (evitar `/api/v1/api/v1`).
- Beneficio: sin CORS; cookies same-origin siguen aplicando; la UI no cambia.

### 2) Sesión en modo remoto = sesión Java
- `POST /api/v1/auth/login` (Next) -> proxy a Java `/auth/login`; reenvía el body JSON y devuelve status/body de Java, propagando headers `Set-Cookie` al cliente.
- `POST /api/v1/auth/logout` -> proxy a Java con `Cookie` entrante; propaga `Set-Cookie` de expiración y status 204.
- `GET /api/v1/auth/me` -> proxy a Java con `Cookie` entrante.
- En remoto, Next NO firma ni decodifica `fieldflow_session` con HMAC; la cookie la emite Java.
- En mock, se conserva el comportamiento actual (`encodeSession`/`decodeSession`, `FF_SESSION_SECRET`).

### 3) `getSessionPerfil()` remote-aware
- `getSessionPerfil()` es usado por guards server-side (`web/app/tecnico/layout.tsx`, `web/app/admin/(panel)/layout.tsx`) y route handlers.
- Modo mock: comportamiento actual (decodificar cookie local firmada).
- Modo remote: resolver perfil consultando el backend `/api/v1/auth/me` reenviando la cookie de la request entrante (o, dentro de un route handler, reutilizando la respuesta de `/me`). Si el backend responde 401/no autenticado, retornar `null`.
- Esto evita depender del formato interno de sesión de Spring.

### 4) Helper de proxy reutilizable
- Ubicación prevista: `web/lib/api/remote-proxy.ts` (o equivalente).
- Responsabilidades: construir URL upstream, reenviar método/query/body, copiar headers relevantes (`cookie`, `content-type`, `accept`, `idempotency-key`), y devolver respuesta con status/headers/body del upstream.
- JSON: reenviar body tal cual; preservar `content-type` de respuesta.
- Multipart (evidencias): reenviar el stream/body original sin reconstruir manualmente el boundary (preservar `content-type` con boundary). No parsear a JSON cuando el request es multipart.
- 204/empty body: no intentar parsear JSON.
- `Set-Cookie`: propagar al response de Next (cuidar múltiples cookies).
- Errores de red/conexión: devolver 502/503 con shape `{ codigo, mensaje }` coherente.

### 5) Manejo de errores y contrato
- Preservar el body de error del backend (campos `codigo`, `mensaje`, `estado_actual` cuando aplique) porque `web/lib/api/ots-tecnico-client.ts` (`ApiHttpError`/`ApiConflictError`) ya los consume.
- No traducir 401/403/404/409 a otros códigos.

### 6) Rutas cubiertas
- Auth: `login`, `logout`, `me`.
- OTs/técnico/admin: `me/ots`, `ots`, `ots/[id]`, `ots/[id]/transiciones`, `equipos/[id]/historial`.
- Ejecución/conformidad: `ejecuciones/[ejecucionId]/evidencias`, `ejecuciones/[ejecucionId]/conformidad`.
- Sync: `sync/cambios`, `sync/cambios/[cambio_id]/refrescar`, `sync/cambios/[cambio_id]/reintentar`, `sync/simular-conflicto`.
- Health: `health` (puede consultar upstream en remote o reportar estado del adaptador; definir comportamiento explícito en implementación).

## Risks / Trade-offs
- **Formato de cookie distinto (Spring vs HMAC local)**: mitigado resolviendo perfil vía `/auth/me` en remoto.
- **Pérdida de headers/body en proxy (multipart/boundary, Idempotency-Key)**: mitigado con helper único y prueba con smoke 24 (evidencia multipart) y transiciones.
- **Doble prefijo `/api/v1`** por convención de `API_BASE_URL`: mitigado normalizando la base.
- **Divergencia mock vs real**: el contrato OpenAPI y la smoke suite son la referencia; mock se mantiene para demo.

## Migration / Rollout
- Sin migración de datos. Activación por env: `API_MODE=remote`, `API_BASE_URL=http://localhost:8080`, backend levantado.
- Rollback: volver `API_MODE=mock`.

## Open Questions
- Confirmar convención final de `API_BASE_URL` (origen vs origen+`/api/v1`) y reflejarla en `web/.env.example` + `web/README.md` (recomendado: aceptar ambas, documentar una).
- `/health` en remoto: ¿proxy a Java `/health` o respuesta compuesta del adaptador? (cualquiera debe ser explícita y no romper clientes actuales).
