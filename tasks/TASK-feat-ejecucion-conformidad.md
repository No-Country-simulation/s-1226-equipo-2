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

## Alcance (resumen)
- Ejecución: checklist editable según reglas, autosave local de borradores.
- Fotos: captura/selección + compresión (JPEG ~1280px) + subida según contrato.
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
- [ ] Borradores se guardan localmente durante la edición (según diseño acordado).
- [ ] No se permite completar trabajo si no se cumplen puertas; mensajes claros.
- [ ] Fotos suben con compresión y estados de error manejados.
- [ ] Conformidad se registra y la OT queda en `pendiente_conformidad` (sin auto-finalizar).
- [ ] `openspec validate feat-ejecucion-conformidad --strict` pasa.

## Notas / bloqueos
- (Completar durante la tarea)