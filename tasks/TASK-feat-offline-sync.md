# Tarea: feat-offline-sync (Asignable)

## Asignado a
- Nombre/handle: ____________________
- Fecha inicio: ____________________
- Fecha objetivo: ___________________

## Objetivo
**Entrega demo (ADR-0006):** implementar la UI de sincronización (panel T6, estados, reintento simulado, advertencia de salida y manejo visual de `409`). El offline real (app shell, cache, borradores y outbox con `Idempotency-Key`) queda diferido y se conserva aquí como referencia.

## Change OpenSpec
- `openspec/changes/feat-offline-sync/`
  - `proposal.md`, `design.md`, `tasks.md`
  - `specs/offline-sync/spec.md`

## Referencias obligatorias
- `README.md` (sección OpenSpec)
- `Decisiones-MVP.md` (D6, D18)
- `design/wireframes-mvp.md` (T6 y flujos clave)
- `contract/openapi.yaml` (idempotencia/errores)

## Dependencias
- Flujos base de técnico (`feat-ots-tecnico`, `feat-ejecucion-conformidad`) definidos o con puntos de integración claros.

## Alcance de la demo (resumen)
- Indicadores de sync por ítem/lote con estados `guardado_local | pendiente | sincronizando | sincronizado | error`.
- Panel T6 con pendientes, errores y reintento manual simulado.
- Banner de `409` con refresco y conservación de datos locales no enviados.
- Advertencia al salir con pendientes críticos.

## Alcance diferido (referencia)
- Service Worker (app shell/assets), IndexedDB (cache, borradores, blobs) y outbox con `Idempotency-Key`.

## Fuera de alcance
- Sync delta complejo, resolución avanzada de conflictos.
- Garantías completas en iOS (documentar limitaciones; demo prioriza Android Chrome).

## Entregables esperados
- Pantalla/panel de sincronización usable con datos simulados.
- Reintento manual y estados visibles.
- UX de `409` y advertencia de salida.

## Definición de hecho (DoD, demo)
> Backend (fase 2026-12-26): los endpoints /sync/* del contrato responden stubs (GET 501, POST 404). Estados de sync UI son responsabilidad de la PWA.
- [ ] Los estados de sync y el panel T6 muestran pendientes/errores simulados. *(backend ✓: stubs /sync/*; UI pendiente)*
- [ ] El reintento manual cambia el estado en la UI. *(backend ✓: `POST .../reintentar` 404 stub; UI pendiente)*
- [ ] `409` se maneja con UX clara (refrescar) y sin pérdida de datos locales no enviados. *(backend ✓: 409 + `estado_actual`; UX front pendiente)*
- [x] `openspec validate feat-offline-sync --strict` pasa.

## Notas / bloqueos
- (Completar durante la tarea)