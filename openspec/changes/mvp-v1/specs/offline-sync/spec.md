# Capability: offline-sync

## ADDED Requirements

### Requirement: Lectura cacheada para trabajo en campo
El sistema SHALL permitir acceder a información esencial de OTs asignadas (al menos datos necesarios para continuar el flujo definido en `design.md`) desde almacenamiento local (IndexedDB) cuando no haya conectividad, complementado por cache de app shell mediante Service Worker.

#### Scenario: Apertura de OT previamente cargada sin red
- **WHEN** el técnico abre una OT ya cacheada con el dispositivo sin conexión
- **THEN** el sistema muestra la información cacheada disponible y permite capturar borradores localmente

### Requirement: Outbox de comandos y evidencias
El sistema SHALL encolar operaciones de escritura (transiciones, actualizaciones de ejecución, evidencias, conformidad) en una cola local (outbox) cuando no sea posible completar la sincronización inmediata, asignando un `Idempotency-Key` por operación según el contrato.

#### Scenario: Transición encolada sin conexión
- **WHEN** el técnico ejecuta una transición válida en UI pero no hay red
- **THEN** la operación queda en outbox con estado `pendiente` y se reintenta cuando haya conexión (con backoff definido)

#### Scenario: Reintento con idempotencia
- **WHEN** el cliente reintenta enviar una operación ya enviada parcialmente
- **THEN** el sistema usa el mismo `Idempotency-Key` para evitar duplicados de efectos según contrato/backend

### Requirement: Estados de sincronización visibles
El sistema SHALL mostrar estados de sincronización por operación o por lote (al menos `guardado_local`, `pendiente`, `sincronizando`, `sincronizado`, `error`) y permitir reintento manual de operaciones fallidas.

#### Scenario: Fallo de red durante envío
- **WHEN** el envío falla por conectividad o error transitorio
- **THEN** la UI muestra estado `error` o `pendiente` según corresponda y ofrece reintento manual

### Requirement: Manejo de conflicto 409
Si el servidor responde `409` por `estado_esperado` desactualizado, el sistema SHALL marcar la operación como no aplicada exitosamente, refrescar los datos del servidor y mostrar un mensaje claro al usuario, sin sobrescribir silenciosamente el estado remoto.

#### Scenario: Conflicto al sincronizar transición
- **WHEN** el outbox envía una transición y el backend responde `409`
- **THEN** el cliente obtiene el estado actual de la OT y guía al usuario a revisar antes de reintentar

### Requirement: Advertencia ante datos pendientes críticos
El sistema SHALL advertir al usuario cuando existan operaciones pendientes críticas (p. ej. transiciones o evidencias no sincronizadas) antes de acciones destructivas para la sesión/flujo definidas en UX (cerrar sesión, salir de pantalla crítica), según lo especificado en diseño.

#### Scenario: Salida con pendientes
- **WHEN** el usuario intenta abandonar un flujo con operaciones pendientes críticas
- **THEN** el sistema muestra una advertencia y permite cancelar la acción

### Requirement: Límites conocidos de la plataforma
El sistema SHALL documentar y asumir en `mvp-v1` que iOS puede limitar Background Sync y purga de almacenamiento; la demo de offline se valida prioritariamente en Android Chrome con PWA instalada.

#### Scenario: Validación de demo offline
- **WHEN** se valida el flujo offline del MVP
- **THEN** la prueba principal se realiza en Android Chrome con la PWA instalada y se documentan limitaciones en iOS