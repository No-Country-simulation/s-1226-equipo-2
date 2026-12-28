# offline-sync Specification

## Purpose

Brindar al técnico visibilidad de los estados de sincronización, reintento manual
de operaciones fallidas y protección ante salidas con pendientes críticos, con
datos simulados para la demo (ADR-0006). El offline real (Service Worker,
IndexedDB y outbox) queda diferido a una fase posterior.

## Requirements

### Requirement: Estados de sincronización visibles (demo)
El sistema SHALL mostrar estados de sincronización por operación o por lote
(al menos `guardado_local`, `pendiente`, `sincronizando`, `sincronizado`,
`error`) con datos simulados y permitir reintento manual de operaciones
fallidas en la UI.

#### Scenario: Fallo de red durante envío (demo)
- **WHEN** el envío falla por conectividad o error transitorio
- **THEN** la UI muestra estado `error` o `pendiente` según corresponda y
  ofrece reintento manual

### Requirement: Manejo de conflicto 409 (demo)
Si el servidor responde `409` por `estado_esperado` desactualizado, el
sistema SHALL marcar la operación como no aplicada exitosamente, refrescar
los datos del servidor y mostrar un mensaje claro al usuario, sin
sobrescribir silenciosamente el estado remoto.

#### Scenario: Conflicto al sincronizar transición (demo)
- **WHEN** se envía una transición y el backend responde `409`
- **THEN** el cliente obtiene el estado actual de la OT y guía al usuario
  a revisar antes de reintentar

### Requirement: Advertencia ante datos pendientes críticos (demo)
El sistema SHALL advertir al usuario cuando existan operaciones pendientes
críticas (p. ej. transiciones o evidencias no sincronizadas) antes de
acciones destructivas para la sesión/flujo definidas en UX (cerrar sesión,
salir de pantalla crítica), según lo especificado en diseño.

#### Scenario: Salida con pendientes (demo)
- **WHEN** el usuario intenta abandonar un flujo con operaciones pendientes
  críticas
- **THEN** el sistema muestra una advertencia y permite cancelar la acción
