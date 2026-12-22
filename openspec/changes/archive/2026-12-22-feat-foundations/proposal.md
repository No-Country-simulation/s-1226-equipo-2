# Change: feat-foundations (primera change)

## Why
Antes de implementar `feat-auth`, `feat-ots-tecnico`, `feat-ejecucion-conformidad`, `feat-admin-ots` y `feat-offline-sync`, el equipo necesita una base técnica común: app `web/` scaffolded y una capa API `/api/v1` mínima (health + mock) para permitir desarrollo paralelo y validación contra el contrato. El backend Java lo construye otro integrante, así que no se depende de Supabase.

## What Changes
- **Scaffold `web/`** (Next.js 16 App Router, TypeScript estricto, Tailwind CSS) con estructura base de rutas por rol `(auth)`, `(tecnico)`, `(admin)`, scripts de calidad (`lint`, `typecheck`, `test`) y variables de entorno documentadas. **Ya ejecutado** (2026-12-19).
- Implementar **`GET /api/v1/health`** y un **adaptador `mock`** que lea `contract/seed.json` (toggle `API_MODE=mock|remote` documentado). La decisión explícita es **mock-first**: las features arrancan contra mock; el backend Java se integra después con paridad validada contra el contrato.
- Documentar pasos de setup en `web/README.md` para que cada integrante pueda levantar el entorno.

## Impact
- Affected specs: `foundations` (nueva capacidad)
- Affected code (previsto): `web/` (ya creado), Route Handlers bajo `web/app/api/v1/*`.
- Dependencias y fuentes de verdad: `contract/openapi.yaml`, `contract/seed.json`, `Decisiones-MVP.md` (D1–D6, D16–D20), `README.md`, ADR-0006.
- `contract/schema.sql`/`seed.sql` son referencia de reglas, no se aplican en la demo.

## Out of Scope
- Supabase demo (diferido; ver ADR-0006).
- Implementar flujos completos de auth UI (eso es `feat-auth`).
- Pantallas de negocio de técnico/admin (otros `feat-*`).
- Offline PWA completo (SW/IndexedDB/outbox avanzado) — `feat-offline-sync`.

## Order / Unblocks
- Esta es la **primera change** a desarrollar; el scaffold ya está listo, siguen health y mock.
- Orden sugerido: **`feat-foundations` → `feat-auth` → `feat-admin-ots` y `feat-ots-tecnico` en paralelo → `feat-ejecucion-conformidad` → `feat-offline-sync`**.

## Acceptance (resumen)
- `web/` levanta en local, pasa `lint`/`typecheck` base.
- `GET /api/v1/health` responde OK.
- Adaptador mock devuelve datos coherentes con `contract/seed.json` y está activado por `API_MODE=mock`.

## Progreso (2026-12-19)
- [x] Scaffold `web/`, tokens de diseño, layouts placeholders y `web/README.md`.
- [ ] Health, adaptador mock y toggle `API_MODE`.
