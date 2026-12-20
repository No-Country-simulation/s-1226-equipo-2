# ADR-0006 — Backend Java y frontend demo con mocks

- **Estado:** aceptada
- **Fecha:** 2026-12-19
- **Decisión relacionada:** ADR-0001, ADR-0005; sustituye el backend de ADR-0002/0003/0004 para esta entrega

## Contexto

El acuerdo inicial del equipo definía una PWA Next.js con backend Supabase. Antes
de arrancar la implementación, el integrante del backend confirmó que lo hará en
**Java**, y el frente acordó entregar primero **pantallas mockeadas** porque el API
real aún no existe. El contrato OpenAPI 3.1 ya estaba cerrado y es independiente
del lenguaje del servidor, así que puede seguir siendo la fuente de verdad.

## Decisión

- El backend se implementa en **Java**. `contract/openapi.yaml` es el contrato que
  debe respetar; se amplió con `GET /ots` (listado admin) y
  `POST /sync/cambios/{cambio_id}/reintentar` (extensión de la demo).
- La PWA se desarrolla en `web/` con Next.js 16 + TypeScript + Tailwind. Su capa
  `/api/v1` tiene dos modos:
  - `API_MODE=mock`: lee `contract/seed.json` y mantiene estado en memoria.
  - `API_MODE=remote`: reenvía al backend Java usando `API_BASE_URL`.
- Los componentes de UI consumen siempre `/api/v1`; el cambio de mock a Java es
  solo configuración, sin reescrituras de pantallas.
- La sesión de la demo es una cookie httpOnly firmada por la PWA con usuarios del
  seed. No se usa Supabase Auth ni `@supabase/ssr`.
- Los datos visibles son los del seed (Hotel Aurora, Bogotá, etc.). `design/fieldflow.pen`
  es referencia visual; sus textos de ejemplo se sustituyen por datos del seed.
- La demo incluye las 9 pantallas Must y controllers interactivos en memoria.
  **No incluye** Service Worker, IndexedDB, outbox real, compresión de fotos ni
  Storage: los indicadores de sincronización se simulan en la UI.
- `contract/schema.sql` y `contract/seed.sql` se conservan como referencia de
  reglas de negocio, no se aplican en esta entrega.

## Consecuencias

- Ya no hay dependencia de Supabase para levantar la demo: basta `npm install` y
  `npm run dev` en `web/`.
- Los cambios `feat-*` siguen siendo las unidades de trabajo; sus specs de
  Supabase/offline real quedan diferidas o adaptadas a la demo según se documentó
  en cada change.
- Para integrar Java: levantar el servicio, poner `API_MODE=remote` y
  `API_BASE_URL`, y validar paridad de las reglas críticas (`409` por
  `estado_esperado`, motivo obligatorio, dueño de la ejecución, puertas de
  evidencia e idempotencia).
- ADR-0002/0003/0004 siguen siendo válidos como decisiones de la fase posterior,
  pero no describen la entrega actual.
