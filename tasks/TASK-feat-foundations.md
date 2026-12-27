# Tarea: feat-foundations (Asignable)

## Asignado a
- Nombre/handle: ____________________
- Fecha inicio: ____________________
- Fecha objetivo: ___________________

## Objetivo
Completar la base técnica común: `GET /api/v1/health` y adaptador `mock` que lea `contract/seed.json` con toggle `API_MODE=mock|remote`. El scaffold de `web/` ya está listo (2026-12-19).

## Change OpenSpec
- `openspec/changes/feat-foundations/`
  - `proposal.md`, `design.md`, `tasks.md`
  - `specs/foundations/spec.md`

## Referencias obligatorias
- `README.md` (sección "Estado de la entrega")
- `web/README.md`
- `docs/adr/0006-backend-java-demo-mock.md`
- `contract/openapi.yaml` (0.2.2), `contract/seed.json`

## Dependencias
- Ninguna para el modo `mock`.
- Backend Java (en construcción) solo para `API_MODE=remote`.

## Alcance (resumen)
- Endpoint `GET /api/v1/health`.
- Carga de `contract/seed.json` y estado en memoria del mock.
- Toggle `API_MODE=mock|remote` documentado en `web/README.md`.

## Fuera de alcance
- Supabase (diferido, ADR-0006).
- Pantallas de negocio (otros `feat-*`).
- Offline real (SW/IndexedDB/outbox).

## Entregables esperados
- Health respondiendo OK.
- Mock sirviendo datos coherentes con el seed.
- Variables de entorno documentadas.

## Definición de hecho (DoD)
- [ ] `GET /api/v1/health` responde OK. *(backend Java — fase actual 2026-12-26)*
- [ ] Con `API_MODE=mock` los endpoints leen el seed. *(web PWA — pendiente)*
- [ ] `npm run lint`, `npm run typecheck`, `npm test` pasan. *(web PWA — pendiente)*
- [ ] `openspec validate feat-foundations --strict` pasa.

## Progreso
- [x] Scaffold `web/`, tokens y layouts placeholders (2026-12-19).
- [ ] Health backend Java (`GET /api/v1/health`) + migraciones V2/V3 (fase backend en curso).

## Notas / bloqueos
- (Completar durante la tarea)
