# Design: feat-admin-ots

## Context
- Fuente de verdad: `contract/openapi.yaml` 0.2.1, `Decisiones-MVP.md` (D7, D11, D21–D24), `FieldFlow-MVP.md` §4, ADR-0006.
- Alcance demo: catálogos y listado desde el seed; `GET /ots` se añadió al contrato 0.2.1 para la pantalla A2.

## Decisions
- Acciones de gestión se envían vía `POST /ots/{id}/transiciones` (o endpoints definidos) con `estado_esperado` y `motivo` cuando aplique.
- Catálogos provistos por seed/selects mínimos en MVP (sin CRUD).
- Confirmaciones explícitas para acciones destructivas (cancelar, cierre sin firma, rechazo).

## UI (previsto)
- `(admin)/ots`: listado + botón crear + formulario/modal crear OT.
- `(admin)/ots/[id]`: datos, evidencia, historial, panel de acciones con formularios de motivo.

## Risks
- Complejidad de flujos de asignación/reprogramación → seguir estrictamente contrato/RPC.
- Errores de permisos → validar backend (RLS) y ocultar acciones no permitidas en UI.