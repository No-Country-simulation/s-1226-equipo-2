# Tarea: feat-ots-tecnico (Asignable)

## Asignado a
- Nombre/handle: ____________________
- Fecha inicio: ____________________
- Fecha objetivo: ___________________

## Objetivo
Implementar la experiencia técnico para listar “Mis OTs”, ver detalle + historial de equipo y ejecutar transiciones de campo con control de concurrencia (`estado_esperado`, manejo de `409`).

## Change OpenSpec
- `openspec/changes/feat-ots-tecnico/`
  - `proposal.md`, `design.md`, `tasks.md`
  - `specs/ots-tecnico/spec.md`

## Referencias obligatorias
- `README.md` (sección OpenSpec)
- `contract/openapi.yaml` (endpoints OTs, transiciones, historial)
- `Decisiones-MVP.md` (D12, D23)
- `design/wireframes-mvp.md` (pantallas T2, T3)

## Dependencias
- `feat-auth` implementado o al menos flujo de sesión disponible.
- API disponible (mock leyendo `contract/seed.json` o backend Java) según `API_MODE`.

## Alcance (resumen)
- “Mis OTs”: filtros `desde/hasta/estado`, prioridad/estado/ventana, estados UI.
- Detalle OT: datos completos + asignados + historial equipo (lectura).
- Transiciones: `iniciar_viaje`, `iniciar_trabajo`, `completar_trabajo` con `estado_esperado`.
- Manejo de `409` con refresco y mensaje claro.

## Fuera de alcance
- Ejecución detallada (checklist/fotos/conformidad) → `feat-ejecucion-conformidad`.
- Offline completo/outbox → `feat-offline-sync`.

## Entregables esperados
- Pantallas/listados y detalle funcionales contra API/contrato.
- Flujo de transiciones con validaciones y UX de conflicto.
- Tipos TS alineados al contrato (o generados) si aplica.

## Definición de hecho (DoD)
> Backend (fase 2026-12-26): cubre `GET /me/ots` con filtros, `POST /ots/{id}/transiciones` con 409 `estado_conflicto`. Los ítems de UI/409-UX dependen del front.
- [x] Técnico solo ve sus OTs asignadas. *(backend ✓: `GET /me/ots`)*
- [x] Filtros funcionan según contrato. *(backend ✓: `desde`/`hasta`/`estado`)*
- [ ] Transiciones válidas cambian estado en UI tras respuesta exitosa. *(backend ✓: transiciones 200; falta UI)*
- [ ] `409` muestra mensaje y permite refrescar sin corromper estado local. *(backend ✓: 409 `estado_conflicto`; UX front pendiente)*
- [x] `openspec validate feat-ots-tecnico --strict` pasa.

## Notas / bloqueos
- (Completar durante la tarea)