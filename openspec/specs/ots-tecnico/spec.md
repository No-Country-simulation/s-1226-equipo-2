# ots-tecnico Specification

## Purpose

TBD - created by archiving change feat-ots-tecnico. Update Purpose after archive.

## Requirements

### Requirement: Listado “Mis OTs” para técnico
El sistema SHALL mostrar al técnico autenticado únicamente las Órdenes de Trabajo asignadas a él, con filtros por rango de fechas (`desde`, `hasta`) y por estado, según `GET /me/ots` (o equivalente en `contract/openapi.yaml`).

#### Scenario: Consulta de OTs del día
- **WHEN** el técnico abre “Mis OTs” con rango que incluye hoy
- **THEN** el sistema lista solo OTs asignadas al técnico con prioridad, estado y ventana visibles

#### Scenario: Filtro por estado
- **WHEN** el técnico selecciona un estado específico
- **THEN** el listado muestra solo OTs que coinciden con ese estado

#### Scenario: Usuario sin asignaciones
- **WHEN** el técnico no tiene OTs en el rango/estado consultado
- **THEN** el sistema muestra un estado vacío claro sin exponer OTs de otros técnicos

### Requirement: Detalle de OT con contexto completo
El sistema SHALL presentar el detalle de una OT con cliente, sede (dirección y referencia de acceso), equipo, tipo de servicio, prioridad, ventana, descripción, técnicos asignados y estado actual, según `GET /ots/{id}`.

#### Scenario: Apertura de detalle autorizado
- **WHEN** el técnico dueño/permitido abre el detalle de una OT asignada a su contexto
- **THEN** el sistema muestra toda la información de contexto necesaria para ejecutar el trabajo

#### Scenario: Acceso no autorizado
- **WHEN** un técnico intenta acceder al detalle de una OT que no le corresponde
- **THEN** el sistema deniega el acceso según políticas de API/backend

### Requirement: Historial del equipo en contexto de OT
El sistema SHALL permitir consultar el historial de intervenciones del equipo asociado a la OT (solo lectura) mediante el endpoint definido en el contrato (ej. `GET /equipos/{id}/historial`).

#### Scenario: Visualización de historial
- **WHEN** el técnico abre el historial del equipo desde el detalle de OT
- **THEN** el sistema muestra intervenciones anteriores ordenadas cronológicamente con información disponible en el contrato

### Requirement: Transiciones de campo del técnico con control de concurrencia
El sistema SHALL permitir al técnico dueño ejecutar únicamente las transiciones de campo permitidas (`iniciar_viaje`, `iniciar_trabajo`, `completar_trabajo`) mediante `POST /ots/{id}/transiciones`, incluyendo `estado_esperado`. Si el estado actual no coincide, el sistema SHALL responder conflicto (`409`) y el cliente SHALL reconciliar datos.

#### Scenario: Transición válida desde estado esperado
- **WHEN** el técnico envía una transición válida con `estado_esperado` igual al estado actual del servidor
- **THEN** el sistema aplica la transición y registra historial según reglas del backend

#### Scenario: Conflicto por estado desactualizado
- **WHEN** el técnico envía una transición con `estado_esperado` distinto al estado actual
- **THEN** el sistema responde `409` y la UI debe refrescar el detalle sin aplicar el cambio local como exitoso

### Requirement: Reglas de negocio visibles en el flujo técnico
El sistema SHALL aplicar en el flujo técnico: timestamps definidos por el servidor, historial append-only, y restricciones de rol/dueño (solo técnico dueño para eventos de campo). El sistema SHALL NOT permitir al técnico ejecutar transiciones de gestión reservadas al admin (p. ej. `finalizar`, `cancelar`, `reprogramar`, `asignar`) salvo que el contrato lo permita explícitamente.

#### Scenario: Intento de transición de gestión por técnico
- **WHEN** el técnico intenta invocar una transición de gestión no permitida para su rol
- **THEN** el sistema rechaza la operación (error de autorización/regla de negocio)
