# Capability: ejecucion-conformidad

## ADDED Requirements

### Requirement: Ejecución vinculada a la OT y snapshot de checklist
El sistema SHALL permitir registrar la ejecución en campo asociada a la OT (creación/uso según contrato y RPC), utilizando un snapshot de checklist definido por la plantilla vigente del tipo de servicio en el momento correspondiente (sin alterar ejecuciones históricas).

#### Scenario: Inicio de trabajo crea contexto de ejecución
- **WHEN** el flujo avanza a `en_ejecucion` según reglas de transición
- **THEN** existe un registro de ejecución aplicable para capturar checklist, notas, mediciones y evidencias

### Requirement: Autosave de borradores de ejecución
El sistema SHALL permitir guardar localmente borradores de checklist, notas, mediciones y observaciones (IndexedDB u otro almacenamiento local definido) antes de la sincronización definitiva, sin perder datos al cerrar la PWA o recargar (sujeto a políticas del navegador).

#### Scenario: Guardado local mientras no hay red
- **WHEN** el técnico edita campos de ejecución sin conectividad
- **THEN** los cambios quedan persistidos localmente y se marcan como pendientes de sincronización

### Requirement: Captura y registro de evidencias fotográficas
El sistema SHALL permitir adjuntar fotos a la ejecución con compresión en el cliente (JPEG, tamaño máximo aproximado de 1280 px de lado, salvo ajuste documentado) y registro/subida según `POST .../evidencias` del contrato. Las fotos son recomendadas pero SHALL NOT ser bloqueantes para `completar_trabajo` en `mvp-v1` salvo que una regla futura lo exija y esté documentada.

#### Scenario: Subida exitosa de evidencia
- **WHEN** el técnico adjunta una foto válida y la sincronización tiene éxito
- **THEN** la evidencia queda asociada a la ejecución/OT y visible en el detalle según el contrato

#### Scenario: Foto omitida
- **WHEN** el técnico completa el trabajo sin fotos
- **THEN** el sistema permite avanzar si se cumplen las demás puertas de `completar_trabajo`

### Requirement: Puerta a pendiente de conformidad
El sistema SHALL permitir `completar_trabajo` (`en_ejecucion` → `pendiente_conformidad`) solo si: checklist al 100% (ítems `N/A` requieren justificación/observación según reglas del dominio) y al menos una nota u observación registrada. Mediciones obligatorias solo si el tipo de servicio lo define (según contrato/modelo).

#### Scenario: Cumple puertas mínimas
- **WHEN** el técnico solicita completar el trabajo con checklist completo y al menos una nota/observación
- **THEN** el sistema permite la transición (sujeto a `estado_esperado` y permisos)

#### Scenario: No cumple checklist o falta nota
- **WHEN** el técnico solicita completar el trabajo sin checklist completo o sin nota/observación requerida
- **THEN** el sistema bloquea la acción con mensaje claro y no cambia el estado

### Requirement: Registro de conformidad como dato
El sistema SHALL permitir registrar conformidad vía `POST .../conformidad` (o endpoint equivalente) con: firmante (nombre, cargo), comentario, resultado (`conforme`, `conforme_con_observaciones`, `no_conforme`, `sin_firma`) y firma. El registro de conformidad SHALL NOT cambiar `estado_actual` de la OT por sí solo; el cierre lo realiza el admin mediante transiciones de gestión.

#### Scenario: Registro de conformidad exitoso
- **WHEN** el técnico envía un payload de conformidad válido
- **THEN** el sistema persiste el dato de conformidad (firma almacenada como PNG en storage privado según D9; la BD guarda referencia/metadatos) y mantiene la OT en `pendiente_conformidad` hasta acción del admin

#### Scenario: Intento de usar conformidad para finalizar desde cliente técnico
- **WHEN** el flujo del técnico intenta finalizar la OT directamente como efecto de conformidad
- **THEN** el sistema no expone esa acción como finalización automática; la finalización ocurre solo por eventos de admin (según contrato)

### Requirement: Integridad de evidencia y trazabilidad
El sistema SHALL asociar evidencias (fotos, respuestas de checklist, conformidad) a la ejecución y a la OT/equipo/técnico correspondientes, y SHALL NOT permitir sobrescribir historial de estados desde la PWA.

#### Scenario: Historial inmutable desde cliente
- **WHEN** la PWA intenta modificar o eliminar entradas del historial de estados
- **THEN** la operación no está disponible y el backend mantiene el historial append-only