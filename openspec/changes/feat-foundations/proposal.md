# Change: feat-foundations (primera change)

## Why
Antes de implementar `feat-auth`, `feat-ots-tecnico`, `feat-ejecucion-conformidad`, `feat-admin-ots` y `feat-offline-sync`, el equipo necesita una base técnica común: proyecto Supabase demo preparado, app `web/` scaffolded y una capa API `/api/v1` mínima (health + mock) para permitir desarrollo paralelo y validación contra el contrato.

## What Changes
- Preparar **Supabase demo** (cloud o local según D20): aplicar `contract/schema.sql` y `contract/seed.sql`, configurar Auth con usuarios/roles demo, y bucket privado `evidencias` con políticas mínimas para demo.
- Crear **scaffold `web/`** (Next.js 16 App Router, TypeScript estricto, Tailwind CSS) con estructura base de rutas por rol `(auth)`, `(tecnico)`, `(admin)`, scripts de calidad (`lint`, `typecheck`, `test`) y variables de entorno documentadas.
- Implementar **`GET /api/v1/health`** (o ruta equivalente definida en el contrato) y un **adaptador `mock`** que lea `contract/seed.json` (con toggle `API_MODE=mock|supabase` documentado). La **decisión explícita** de este change es **mock-first**: el desarrollo de features arranca contra mock; `supabase` real se integra por etapas posteriores (paridad validada contra contrato).
- Documentar pasos de setup en `README.md` (o guía en `web/README.md` enlazada) para que cada integrante pueda levantar el entorno.

## Impact
- Affected specs: `foundations` (nueva capacidad)
- Affected code (previsto): `web/` (nuevo), configuración Supabase/documentación, Route Handlers bajo `web/app/api/v1/*`.
- Dependencias y fuentes de verdad: `contract/openapi.yaml`, `contract/schema.sql`, `contract/seed.sql`, `contract/seed.json`, `Decisiones-MVP.md` (D1–D6, D16–D20), `README.md`.

## Out of Scope
- Implementar flujos completos de auth UI más allá de lo mínimo necesario para verificar rutas/guardas base (eso es `feat-auth`).
- Implementar pantallas de negocio de técnico/admin (otros `feat-*`).
- Offline PWA completo (SW/IndexedDB/outbox avanzado) — `feat-offline-sync`.
- Hardening de producción completo.

## Order / Unblocks
- Esta es la **primera change** a desarrollar antes del resto.
- Tras completar `feat-foundations`, el orden sugerido es: **`feat-auth` → luego `feat-admin-ots` y `feat-ots-tecnico` en paralelo → `feat-ejecucion-conformidad` → `feat-offline-sync`**.

## Acceptance (resumen)
- Supabase demo reproducible desde repo (documentado) con schema+seed aplicados y usuarios demo.
- `web/` levanta en local, pasa `lint`/`typecheck` base.
- `GET /api/v1/health` responde OK.
- Adaptador mock devuelve datos coherentes con `contract/seed.json` y está activado por `API_MODE=mock` (default recomendado en dev inicial).