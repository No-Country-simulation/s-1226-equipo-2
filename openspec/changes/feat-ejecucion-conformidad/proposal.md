# Change: feat-ejecucion-conformidad

## Why
El técnico debe registrar la ejecución en campo (checklist, notas/mediciones/observaciones, fotos) y la conformidad del cliente para completar el cierre operativo desde campo (dejando la OT en `pendiente_conformidad` para que admin finalice).

## What Changes
- Pantalla/flujo de Ejecución: cargar checklist (snapshot), autosave local de borradores, edición de respuestas/notas/mediciones.
- Captura de fotos con compresión client-side y subida según contrato.
- Puerta a `pendiente_conformidad`: validar checklist 100% (N/A con justificación) + ≥1 nota/observación antes de `completar_trabajo`.
- Flujo de Conformidad: formulario + firma en canvas (PNG) + envío de datos (no cambia estado).

## Impact
- Affected specs: `ejecucion-conformidad`
- Affected code (previsto): UI ejecución/conformidad, storage local (borradores), integración evidencias/conformidad con API, utilidades de compresión de imagen.
- Dependencias: `feat-ots-tecnico` (detalle y transiciones base), `contract/openapi.yaml`, adaptador `mock` (o backend Java en `API_MODE=remote`) y endpoint de evidencias según contrato.

## Out of Scope
- Outbox/offline avanzado y sincronización robusta — cubierto en `feat-offline-sync` (esta feature puede asumir online o integrar puntos de integración definidos).
- Acciones de cierre final por admin — `feat-admin-ots`.

## Acceptance (resumen)
- Borradores se guardan localmente durante edición.
- No se permite `completar_trabajo` sin cumplir puertas mínimas.
- Conformidad se registra como dato; estado permanece en `pendiente_conformidad` hasta acción admin.