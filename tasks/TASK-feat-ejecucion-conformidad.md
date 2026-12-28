# Tarea: feat-ejecucion-conformidad (Asignable)

## Asignado a
- Nombre/handle: ____________________
- Fecha inicio: ____________________
- Fecha objetivo: ___________________

## Objetivo
Implementar el flujo de ejecución en campo (checklist snapshot, notas/mediciones/observaciones, fotos) y la conformidad del cliente, dejando la OT en `pendiente_conformidad` para cierre por admin.

## Change OpenSpec
- `openspec/changes/feat-ejecucion-conformidad/`
  - `proposal.md`, `design.md`, `tasks.md`
  - `specs/ejecucion-conformidad/spec.md`

## Referencias obligatorias
- `README.md` (sección OpenSpec)
- `contract/openapi.yaml`
- `Decisiones-MVP.md` (D7, D9, D10, D14, D25)
- `FieldFlow-MVP.md` §8.5 (puertas de evidencia)
- `design/wireframes-mvp.md` (pantallas T4, T5)

## Dependencias
- `feat-ots-tecnico` (detalle y transiciones base) disponible.
- Endpoints de ejecución/evidencias/conformidad disponibles.

## Alcance de la demo (resumen)
- Ejecución: checklist editable según reglas y estado visual "Guardado local" (IndexedDB diferido).
- Fotos: captura/selección + previsualización local y estados de carga simulados (compresión/Storage diferidos).
- `completar_trabajo`: solo si checklist 100% (N/A con justificación) + ≥1 nota/obs.
- Conformidad: formulario + firma canvas (PNG) + envío; no cambia estado.

## Fuera de alcance
- Outbox/offline avanzado → `feat-offline-sync`.
- Cierre final por admin → `feat-admin-ots`.

## Entregables esperados
- Pantallas Ejecución y Conformidad funcionales.
- Validaciones de puertas visibles en UI y respetadas por backend.
- Manejo de estados de carga/error en subida de fotos.

## Definición de hecho (DoD)
> Backend (fase 2026-12-26): cubre puertas de evidencia en `completar_trabajo`/`finalizar`, `PATCH /ejecuciones` y `POST .../conformidad` (admin, sin auto-finalizar). Ítems de UI dependen del front.
- [ ] La UI muestra "Guardado local" durante la edición (autosave real diferido). *(backend ✓: `PATCH /ejecuciones` autosave; falta UI)*
- [x] No se permite completar trabajo si no se cumplen puertas; mensajes claros. *(backend ✓: 400 `evidencia_incompleta`)*
- [ ] Las fotos muestran estados de carga/error simulados (compresión real diferida). *(backend ✓: `POST .../evidencias` 201/409/413; falta UI)*
- [x] Conformidad se registra y la OT queda en `pendiente_conformidad` (sin auto-finalizar). *(backend ✓)*
- [x] `openspec validate feat-ejecucion-conformidad --strict` pasa.

## Notas / bloqueos
- (Completar durante la tarea)