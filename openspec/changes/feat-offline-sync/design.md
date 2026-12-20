# Design: feat-offline-sync

## Context
- Fuente de verdad: `Decisiones-MVP.md` (D6, D18), `openspec/changes/mvp-v1/design.md` sección Offline, ADR-0006.
- Alcance demo: solo indicadores visuales y panel T6; sin SW/IndexedDB/outbox reales.

## Decisions (fase posterior; no implementados en la demo)
- SW para app shell; no cachear HTML autenticado sensible de forma insegura más allá de lo necesario para app shell según enfoque elegido.
- IndexedDB para: lista/detalles cacheados, borradores de ejecución, blobs de fotos pendientes, cola outbox.
- Cada operación en outbox lleva `Idempotency-Key` (generada una vez por operación lógica).
- Backoff simple para reintentos; UI muestra `guardado_local | pendiente | sincronizando | sincronizado | error`.

## Integration points
- `feat-ots-tecnico`: encolar transiciones cuando offline o como estrategia unificada.
- `feat-ejecucion-conformidad`: persistir borradores y encolar updates/evidencias/conformidad.

## Risks
- Cuotas/evicción de almacenamiento en móviles → estrategia de limpieza y advertencias.
- iOS limita capacidades PWA → documentar y enfocar demo en Android.