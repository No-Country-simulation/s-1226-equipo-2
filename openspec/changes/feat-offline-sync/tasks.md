# Tasks: feat-offline-sync

> Alcance demo (ADR-0006): se implementa la sección 4 (UI/UX) con datos simulados.
> Las secciones 1–3 y 5.1–5.2 quedan diferidas a la fase de offline real.

## 1. Service Worker & cache (diferido)
- [ ] 1.1 (Diferido) Configurar SW (Serwist u otra opción) para app shell/assets
- [ ] 1.2 (Diferido) Definir estrategia de cache de lectura para rutas/datos de OT

## 2. IndexedDB & outbox (diferido)
- [ ] 2.1 (Diferido) Modelar stores (cache OTs, borradores, outbox, blobs)
- [ ] 2.2 (Diferido) Implementar outbox con estados, `Idempotency-Key`, reintentos y backoff

## 3. Integración con flujos (diferido)
- [ ] 3.1 (Diferido) Integrar en transiciones del técnico (encolar si offline)
- [ ] 3.2 (Diferido) Integrar en ejecución/conformidad (borradores + cola)

## 4. UI/UX (demo)
- [ ] 4.1 Indicadores de sync y panel de sincronización T6 con pendientes/errores simulados
- [ ] 4.2 Reintento manual simulado vía `POST /sync/cambios/{id}/reintentar`
- [ ] 4.3 Manejo UX de `409`: banner, refresco y conservación de cambios locales
- [ ] 4.4 Advertencia al salir con pendientes críticos

## 5. Validación
- [ ] 5.1 Verificar estados y reintento en la UI de la demo
- [ ] 5.2 (Diferido) Probar modo avión real, `Idempotency-Key` y no duplicación de efectos
- [ ] 5.3 Ejecutar `openspec validate feat-offline-sync --strict`