# Design: feat-foundations

## Context
- Proyecto: FieldFlow MVP (PWA Next.js + Supabase). Contrato-first (`contract/openapi.yaml`).
- Objetivo de esta change: desbloquear desarrollo paralelo con una base estable (infra demo + scaffold + API mínima mock).

## Decisions
- **Mock-first (explícito):** el desarrollo inicial de features usa `API_MODE=mock` leyendo `contract/seed.json`. La integración con Supabase real se hace después, validando paridad contra el contrato y reglas de negocio (409, motivos, idempotencia donde aplique).
- **Estructura web:** Next.js 16 App Router, TypeScript estricto, Tailwind. Route groups sugeridos: `(auth)`, `(tecnico)`, `(admin)`.
- **Capa API:** Route Handlers en `/api/v1/*` implementando el OpenAPI en lo que aplique a esta fase (mínimo `health` + stubs/mock para recursos usados por slices iniciales, según se defina en tasks).
- **Supabase demo:** proyecto cloud o local (D20); aplicar `contract/schema.sql` y `contract/seed.sql` en orden documentado. Bucket `evidencias` privado.

## Supabase (demo)
- Aplicar `contract/schema.sql` → luego `contract/seed.sql`.
- Crear/configurar usuarios Auth de demo con roles `admin` y `tecnico` coherentes con el seed/perfil (documentar credenciales de demo en README seguro para el repo de simulación, o en `contract/README.md` si ya está definido).
- Crear bucket Storage `evidencias` (privado) con políticas mínimas para demo.

## Web scaffold (mínimo)
- `web/package.json` con scripts: `dev`, `build`, `lint`, `typecheck`, `test` (aunque `test` esté vacío al inicio, definido).
- `tsconfig.json` estricto.
- Tailwind configurado.
- Layouts base por route group (placeholders) para evitar 404s durante desarrollo inicial.

## API `/api/v1`
- `GET /api/v1/health` → `{ "status": "ok", ... }` (o forma alineada a convención del equipo).
- Adaptador:
  - `mock`: lee desde `contract/seed.json` (o fuente equivalente versionada).
  - `supabase`: reservado para etapas posteriores (puede quedar como stub con error claro si se llama sin implementar).

## Risks / Trade-offs
- Divergencia mock vs Supabase si no se valida paridad → mitigar con tests de contrato básicos en etapas posteriores y revisión contra `openapi.yaml`.
- Tiempo de setup Supabase → documentar pasos reproducibles y fallbacks (mock-first permite avanzar UI).

## Open questions
- Ubicación exacta de `seed.json` en runtime del `web/` (copiar a `web/` o leer por ruta relativa) — decidir en tasks.