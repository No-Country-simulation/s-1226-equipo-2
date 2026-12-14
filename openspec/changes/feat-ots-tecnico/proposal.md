# Change: feat-ots-tecnico

## Why
El técnico necesita consultar sus OTs asignadas, ver detalle completo (incluyendo historial del equipo) y ejecutar transiciones de campo para operar en terreno.

## What Changes
- Implementar “Mis OTs” con filtros (`desde`, `hasta`, `estado`) y visualización de prioridad/estado/ventana.
- Implementar Detalle de OT + historial del equipo (lectura).
- Implementar transiciones de campo: `iniciar_viaje`, `iniciar_trabajo`, `completar_trabajo` con `estado_esperado` y manejo de `409`.

## Impact
- Affected specs: `ots-tecnico`
- Affected code (previsto): `web/app/(tecnico)/*`, componentes de lista/detalle, cliente API `/api/v1`, manejo de errores/conflictos.
- Dependencias: `feat-auth` (sesión/rol), `contract/openapi.yaml` (endpoints OTs/transiciones/historial), datos seed o backend disponible.

## Out of Scope
- Ejecución detallada (checklist/fotos/conformidad) más allá de lo necesario para transiciones — cubierto en `feat-ejecucion-conformidad`.
- Offline completo (cola/outbox avanzado) — cubierto en `feat-offline-sync` (puede haber cache básica inicial si se decide, pero el alcance completo va ahí).

## Acceptance (resumen)
- Técnico solo ve OTs asignadas a él.
- Detalle muestra información requerida por contrato.
- Transiciones válidas actualizan estado; `409` muestra conflicto y requiere refrescar.