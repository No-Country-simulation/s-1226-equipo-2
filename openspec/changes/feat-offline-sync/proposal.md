# Change: feat-offline-sync

> Alcance demo (ADR-0006): en esta entrega se implementa solo la UI de
> sincronización (panel T6, estados, reintento simulado y advertencia de salida).
> Service Worker, IndexedDB y outbox reales quedan **diferidos**; los requisitos
> de abajo describen esa fase posterior.

## Why
Los técnicos trabajan con conectividad irregular. Se requiere capacidad offline práctica (lectura cacheada, borradores locales, cola de sincronización) sin pérdida de datos y con manejo claro de conflictos.

## What Changes
- Service Worker para app shell/assets (PWA).
- Cache de lectura en IndexedDB para OTs/detalles necesarios.
- Autosave local de borradores de ejecución.
- Outbox para transiciones/evidencias/conformidad con `Idempotency-Key`, reintentos y estados visibles.
- Manejo de `409` al sincronizar y advertencias antes de salir con pendientes críticos.

## Impact
- Affected specs: `offline-sync`
- Affected code (previsto): SW (Serwist u otro), capa IndexedDB, outbox/queue, UI de estados de sync, integración en flujos de `ots-tecnico` y `ejecucion-conformidad`.
- Dependencias: flujos base de técnico implementados (o puntos de integración definidos), `contract/openapi.yaml` (idempotencia/errores).

## Out of Scope
- Sync delta complejo y resolución avanzada de conflictos más allá de `estado_esperado` + refresco.
- Background Sync garantizado en iOS (se documenta limitación; demo prioriza Android Chrome).

## Acceptance (resumen)
- Se puede visualizar información cacheada sin red (según estrategia definida).
- Operaciones fallidas quedan en outbox con reintento y estados claros.
- `409` dispara reconciliación (refrescar) sin perder datos locales no enviados.