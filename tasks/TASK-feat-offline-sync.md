# Tarea: feat-offline-sync (Asignable)

## Asignado a
- Nombre/handle: ____________________
- Fecha inicio: ____________________
- Fecha objetivo: ___________________

## Objetivo
Habilitar operación offline práctica (app shell cache, cache de lectura, borradores locales, outbox con `Idempotency-Key`) y sincronización controlada con manejo de conflictos `409`.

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

## Alcance (resumen)
- Service Worker (app shell/assets).
- IndexedDB: cache lectura, borradores, outbox, blobs.
- Outbox con estados, reintentos/backoff, `Idempotency-Key`.
- UI de sync + advertencia al salir con pendientes críticos.
- Manejo de `409` al sincronizar (refrescar + reconciliar).

## Fuera de alcance
- Sync delta complejo, resolución avanzada de conflictos.
- Garantías completas en iOS (documentar limitaciones; demo prioriza Android Chrome).

## Entregables esperados
- SW configurado y cache mínima funcional.
- Outbox operativo integrado en flujos clave.
- Pantalla/panel de sincronización usable.

## Definición de hecho (DoD)
- [ ] En modo avión se puede ver info cacheada y capturar borradores según estrategia definida.
- [ ] Al volver red, el outbox sincroniza sin duplicar efectos (idempotencia).
- [ ] `409` se maneja con UX clara (refrescar) y sin pérdida de datos locales no enviados.
- [ ] `openspec validate feat-offline-sync --strict` pasa.

## Notas / bloqueos
- (Completar durante la tarea)