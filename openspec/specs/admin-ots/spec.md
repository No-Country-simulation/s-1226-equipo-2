# admin-ots Specification

## Purpose

TBD - created by archiving change feat-admin-ots. Update Purpose after archive.

## Requirements

### Requirement: Acceso admin a gestión de OTs
El sistema SHALL permitir a usuarios con rol `admin` acceder a las rutas de administración `(admin)` y gestionar OTs según el contrato, mientras usuarios `tecnico` no acceden a estas rutas. El listado se obtiene mediante `GET /ots`.

#### Scenario: Admin lista o gestiona OTs
- **WHEN** un usuario admin autenticado entra al área de administración
- **THEN** puede acceder a las pantallas mínimas de gestión definidas en `design.md`, incluido el listado de OTs vía `GET /ots`

### Requirement: Creación de OT
El sistema SHALL permitir al admin crear una Orden de Trabajo mediante `POST /ots` (u endpoint definido) con los campos requeridos por el contrato (cliente, sede, equipo, tipo de servicio, prioridad, ventana, duración, etc.).

#### Scenario: Creación exitosa
- **WHEN** el admin envía datos válidos para una nueva OT
- **THEN** el sistema crea la OT y la deja disponible para asignación/flujo según reglas de negocio

#### Scenario: Datos inválidos
- **WHEN** el admin envía datos incompletos o inválidos
- **THEN** el sistema rechaza la creación con errores claros

### Requirement: Asignación de técnico con validación de solapamiento
El sistema SHALL permitir al admin asignar un técnico a una OT mediante el mecanismo definido en el contrato/RPC, aplicando validación de solapamiento básico por técnico y ventana/fecha según `D11`.

#### Scenario: Asignación sin solapamiento
- **WHEN** el admin asigna un técnico cuya agenda no se solapa con la ventana solicitada
- **THEN** la asignación se registra y la OT queda en estado consistente con el flujo (`asignada` o transición equivalente según contrato)

#### Scenario: Asignación con solapamiento
- **WHEN** el admin intenta asignar un técnico con conflicto de agenda
- **THEN** el sistema rechaza la operación con mensaje claro

### Requirement: Detalle admin con evidencia e historial
El sistema SHALL mostrar al admin el detalle de la OT incluyendo evidencia (fotos, checklist respondido, notas, conformidad/firma cuando exista) e historial de estados, en modo lectura y con acciones de gestión permitidas.

#### Scenario: Revisión previa al cierre
- **WHEN** el admin abre una OT en `pendiente_conformidad`
- **THEN** puede revisar evidencia y datos de conformidad antes de ejecutar una acción de cierre

### Requirement: Acciones de gestión por admin
El sistema SHALL permitir al admin ejecutar acciones de gestión definidas en el contrato (p. ej. `finalizar`, `cierre_sin_firma` con motivo, `rechazo_conformidad` si aplica, `reprogramar` con motivo, `cancelar` con motivo, y movimientos de agenda/asignación según RPC), respetando reglas de transición y `estado_esperado`.

#### Scenario: Finalización tras conformidad válida
- **WHEN** el admin ejecuta `finalizar` en una OT en estado permitido con condiciones cumplidas
- **THEN** la OT pasa a `finalizada` según el contrato y se registra historial

#### Scenario: Cierre sin firma
- **WHEN** el admin ejecuta `cierre_sin_firma` con motivo obligatorio
- **THEN** el sistema registra el cierre con el resultado/motivo correspondiente según reglas D7/D8

#### Scenario: Cancelación con motivo
- **WHEN** el admin cancela una OT desde un estado permitido incluyendo `pendiente_conformidad` con motivo obligatorio
- **THEN** la OT pasa a `cancelada` y se conserva evidencia/historial según D21

### Requirement: Separación de responsabilidades admin vs técnico
El sistema SHALL impedir que el admin ejecute eventos de campo exclusivos del técnico dueño (p. ej. `iniciar_viaje`, `iniciar_trabajo`, `completar_trabajo`) salvo que el contrato lo permita explícitamente; dichas acciones corresponden al técnico en `mvp-v1`.

#### Scenario: Admin no ejecuta evento de campo del técnico
- **WHEN** un usuario admin intenta invocar una transición de campo reservada al técnico dueño
- **THEN** el sistema rechaza la operación por regla de rol/dueño según el contrato
