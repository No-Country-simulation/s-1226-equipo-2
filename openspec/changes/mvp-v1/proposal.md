# Change: mvp-v1 (FieldFlow PWA MVP)

## Why
El equipo necesita una entrega demostrable en 4 semanas: la operación de servicios técnicos en campo hoy está fragmentada (planillas/WhatsApp) y no hay trazabilidad ni evidencia confiable. Este cambio define el MVP entregable: **una sola PWA Next.js** (técnico mobile-first + admin desktop-first) con backend **Supabase**, contrato-first (`contract/openapi.yaml`) y flujo end-to-end demostrable (incluyendo modo avión con sincronización controlada).

## What Changes
- Crear el alcance y artefactos SDD para el MVP `mvp-v1`: proposal, design, tasks y specs EARS (auth, ots-tecnico, ejecucion-conformidad, offline-sync, admin-ots).
- Establecer reglas no negociables del dominio: máquina de estados de OT, transiciones por comando con `estado_esperado` (409), historial append-only, efectos transaccionales en `transicionar_ot`, conformidad como dato (no estado), evidencias/firma según contrato y decisiones D1–D26.
- Definir el MVP por rol:
  - **Técnico (Must):** login/sesión por cookie httpOnly, “Mis OTs”, detalle+historial equipo, transiciones de campo (`en_camino`→`en_ejecucion`→`pendiente_conformidad`), ejecución (checklist snapshot, notas/mediciones/observaciones, fotos comprimidas), conformidad (firma canvas + datos), estado de sincronización y offline (cache+autosave+outbox).
  - **Admin (Must, recorte):** login admin, crear OT + asignar (solapamiento básico), detalle con evidencia/historial y acciones de gestión (finalizar/cierre sin firma, rechazo/reprogramar/cancelar/movimientos según contrato). Catálogos por seed (sin CRUD en MVP).
- Dejar explícitos **fuera de alcance (Won't)** para esta iteración: CRUD catálogos, recurrencias, dashboards/reportes, notificaciones push, sync delta complejo, editor de plantillas, roles granulares avanzados.

## Impact
- Affected specs (nuevas capacidades a definir): `auth`, `ots-tecnico`, `ejecucion-conformidad`, `offline-sync`, `admin-ots`.
- Affected code (previsto, a implementar en etapas): `web/` (Next.js 16 App Router), Route Handlers `/api/v1` con adaptadores `mock` y `supabase`, integración Supabase Auth/DB/Storage, PWA (Service Worker + IndexedDB + outbox), tests (unit/outbox/contrato/E2E).
- Dependencias y fuentes de verdad:
  - Contrato API: `contract/openapi.yaml` (OpenAPI 3.1)
  - Esquema/seed: `contract/schema.sql`, `contract/seed.sql`, `contract/seed.json`
  - Decisiones: `Decisiones-MVP.md` (D1–D26), `FieldFlow-MVP.md`, `FieldFlow-Referencia.md`
  - ADRs: `docs/adr/0001..0005`

## Assumptions (MVP)
- Entorno objetivo demo: **Vercel + Supabase cloud**; local como respaldo (D20).
- Demo principal en **PWA instalada en Android Chrome** (limitaciones iOS aceptadas para demo) (D18/D20).
- Un solo desarrollador; se prioriza ruta crítica (técnico end-to-end) y admin mínimo para habilitar demo.
- Checklist proviene de plantilla por `tipo_servicio` vía seed/snapshot en ejecución (D10).

## Non-goals
- Calidad de producción (seguridad hardening exhaustivo, observabilidad completa, escalado) fuera del alcance de simulación.
- Resolver conflictos offline complejos (solo `estado_esperado` + 409 + cola visible).
- Construir paneles avanzados o analítica.