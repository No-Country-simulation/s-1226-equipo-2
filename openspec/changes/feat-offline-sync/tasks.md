# Tasks: feat-offline-sync

## 1. Service Worker & cache
- [ ] 1.1 Configurar SW (Serwist u otra opción) para app shell/assets
- [ ] 1.2 Definir estrategia de cache de lectura para rutas/datos de OT (mínimo viable)

## 2. IndexedDB & outbox
- [ ] 2.1 Modelar stores (cache OTs, borradores, outbox, blobs)
- [ ] 2.2 Implementar outbox con estados, `Idempotency-Key`, reintentos y backoff

## 3. Integración con flujos
- [ ] 3.1 Integrar en transiciones del técnico (encolar si offline o fallo de red)
- [ ] 3.2 Integrar en ejecución/conformidad (borradores + cola de evidencias/conformidad)

## 4. UI/UX
- [ ] 4.1 Indicadores de sync y pantalla/panel de sincronización
- [ ] 4.2 Manejo UX de `409` tras sync
- [ ] 4.3 Advertencia al salir con pendientes críticos

## 5. Validación
- [ ] 5.1 Probar modo avión: lectura cacheada + captura + cola + sync al reconectar
- [ ] 5.2 Probar reintentos y `Idempotency-Key` (no duplicar efectos)
- [ ] 5.3 Ejecutar `openspec validate feat-offline-sync --strict`