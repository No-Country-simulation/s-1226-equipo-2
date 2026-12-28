# Tasks: feat-offline-sync

> Alcance demo (ADR-0006): se implementa la sección 4 (UI/UX) con datos simulados.
> El offline real (Service Worker, IndexedDB, outbox e integración con flujos) queda
> documentado al final como diferido para una fase posterior.

## 4. UI/UX (demo)
- [x] 4.1 Indicadores de sync y panel de sincronización T6 con pendientes/errores simulados
- [x] 4.2 Reintento manual simulado vía `POST /sync/cambios/{id}/reintentar`
- [x] 4.3 Manejo UX de `409`: banner, refresco y conservación de cambios locales
- [x] 4.4 Advertencia al salir con pendientes críticos

## 5. Validación
- [x] 5.1 Verificar estados y reintento en la UI de la demo
- [x] 5.3 Ejecutar `openspec validate feat-offline-sync --strict`

## Diferido a fase offline real (ADR-0006; fuera de alcance demo)
- 1.1 Configurar SW (Serwist u otra opción) para app shell/assets
- 1.2 Definir estrategia de cache de lectura para rutas/datos de OT
- 2.1 Modelar stores (cache OTs, borradores, outbox, blobs)
- 2.2 Implementar outbox con estados, `Idempotency-Key`, reintentos y backoff
- 3.1 Integrar en transiciones del técnico (encolar si offline)
- 3.2 Integrar en ejecución/conformidad (borradores + cola)
- 5.2 Probar modo avión real, `Idempotency-Key` y no duplicación de efectos
