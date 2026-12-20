# ADR-0005 — Una sola PWA Next.js para técnico y admin

- **Estado:** aceptada
- **Fecha:** 2026-12-12
- **Decisión relacionada:** D13, D16, D17, D19, D20

## Contexto

El alcance v1 planteaba dos frontends: una app móvil Flutter para el técnico y una
web Next.js mínima para el admin. Con un solo desarrollador y cuatro semanas, eso
duplica auth, componentes, despliegue y pruebas. Además, el equipo ya trabaja con
React/Next.js y la entrega es una demo, no una app de tiendas.

## Decisión

- **Una sola aplicación Next.js 16 + React + TypeScript + Tailwind** (App Router),
  instalable como **PWA**.
- Route groups por rol: `(auth)`, `(tecnico)` y `(admin)`, con layouts distintos
  (mobile-first vs desktop-first) y guardas en middleware.
- **Capa `/api/v1`** con Route Handlers que implementan `contract/openapi.yaml`.
  Dos adaptadores intercambiables: `mock` (lee `contract/seed.json`) y `remote`
  (backend Java vía `API_BASE_URL`). La UI nunca habla con Postgres directo.
- Auth por **cookies httpOnly**; en la demo las emite el adaptador `mock`
  (ver ADR-0002 y ADR-0006).
- Offline con service worker + IndexedDB + outbox queda **diferido** en la demo;
  por ahora solo se muestran los estados en la UI (ver ADR-0003).
- **SDD con OpenSpec** como metodología y **Pen.dev** como fuente de diseño.
- Demo: PWA instalada en **Android Chrome** + admin en desktop. El despliegue con
  Supabase cloud queda fuera del acuerdo actual; se documentará cuando exista el
  backend Java (ver ADR-0006).

## Consecuencias

- Se retiran Flutter, `go_router`, `dio`, Riverpod/Bloc y `flutter_secure_storage`
  de la documentación y del plan.
- Un único deploy, un único design system y una sola suite E2E.
- La capa `/api/v1` añade ~2 días de trabajo frente a llamar Supabase directo,
  pero conserva el contrato, el mock y los tests de contrato ya construidos.
- La PWA tiene límites de plataforma: en iOS no hay instalación completa ni
  Background Sync; se acepta y se documenta.
- El admin y el técnico comparten sesión y backend, pero no layout ni navegación.
