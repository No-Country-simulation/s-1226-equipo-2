# Design: feat-ots-tecnico

## Context
- Fuente de verdad: `contract/openapi.yaml` 0.2.1, `Decisiones-MVP.md` (D12, D23), `openspec/changes/mvp-v1/design.md`, ADR-0006.
- Alcance demo: datos de `contract/seed.json` en `API_MODE=mock`; backend Java en `API_MODE=remote`.

## Decisions
- Consumir API via `/api/v1` (adaptador mock primero recomendado para desarrollo independiente).
- Manejo de `409`: mostrar mensaje claro (“el estado cambió”), ofrecer refrescar detalle, no sobrescribir silenciosamente.
- UI debe reflejar que solo el técnico dueño ejecuta eventos de campo.

## UI (previsto)
- `(tecnico)/mis-ots`: lista, filtros, estados de carga/error/empty.
- `(tecnico)/ots/[id]`: detalle, historial equipo, acciones de transición según estado y rol.

## API endpoints (referencia)
- `GET /me/ots` (o equivalente definido en OpenAPI)
- `GET /ots/{id}`
- `GET /equipos/{id}/historial` (o equivalente)
- `POST /ots/{id}/transiciones`

## Risks
- Inconsistencia entre estados UI y backend → siempre usar `estado_esperado`.
- Permisos: validar en backend; UI solo oculta acciones no permitidas.