# Design: feat-foundations

## Context
- Proyecto: FieldFlow MVP (PWA Next.js + backend Java en construcción). Contrato-first (`contract/openapi.yaml` 0.2.1).
- Objetivo de esta change: desbloquear desarrollo paralelo con una base estable (scaffold + API mínima mock).

## Decisions
- **Mock-first (explícito):** el desarrollo inicial de features usa `API_MODE=mock` leyendo `contract/seed.json`. La integración con el backend Java se hace después en `API_MODE=remote`, validando paridad contra el contrato y reglas de negocio (409, motivos, idempotencia donde aplique).
- **Estructura web:** Next.js 16 App Router, TypeScript estricto, Tailwind. Route groups: `(auth)`, `(tecnico)`, `(admin)`.
- **Capa API:** Route Handlers en `/api/v1/*` implementando el OpenAPI en lo que aplique a esta fase (mínimo `health` + stubs/mock para recursos usados por slices iniciales).
- **Sin Supabase:** `schema.sql`/`seed.sql` solo se conservan como referencia de reglas (ADR-0006).

## Web scaffold (hecho 2026-12-19)
- `web/package.json` con scripts: `dev`, `build`, `start`, `lint`, `typecheck`, `test`.
- `tsconfig.json` estricto y Tailwind v4 con tokens del `.pen` en `app/globals.css`.
- Layouts base por route group (placeholders) para evitar 404s durante desarrollo inicial.
- `.env.example` con `API_MODE`, `API_BASE_URL` y `FF_SESSION_SECRET`.

## API `/api/v1`
- `GET /api/v1/health` → `{ "status": "ok" }` (o forma alineada a convención del equipo).
- Adaptador:
  - `mock`: lee desde `contract/seed.json` (o fuente versionada equivalente) y mantiene estado en memoria.
  - `remote`: reenvía a `API_BASE_URL` (backend Java); puede quedar como stub con error claro si aún no está disponible.

## Risks / Trade-offs
- Divergencia mock vs backend Java si no se valida paridad → mitigar con tests de contrato básicos en etapas posteriores y revisión contra `openapi.yaml`.
- El estado en memoria del mock se pierde al reiniciar → aceptable para la demo.

## Open questions
- Ubicación exacta de `seed.json` en runtime del `web/` (leer por ruta relativa o copiar a `web/`) — decidir en tasks de implementación.
