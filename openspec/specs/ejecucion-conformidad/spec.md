# ejecucion-conformidad Specification

## Purpose

TBD - created by archiving change feat-ejecucion-conformidad. Update Purpose after archive.

## Requirements

### Requirement: Ejecución vinculada a la OT y snapshot de checklist
El sistema SHALL permitir registrar la ejecución en campo asociada a la OT
(creación/uso según contrato y RPC), utilizando un snapshot de checklist
definido por la plantilla vigente del tipo de servicio en el momento
correspondiente (sin alterar ejecuciones históricas).

#### Scenario: Inicio de trabajo crea contexto de ejecución
- **WHEN** el flujo avanza a `en_ejecucion` según reglas de transición
- **THEN** existe un registro de ejecución aplicable para capturar checklist,
  notas, mediciones y evidencias

### Requirement: Estado visual de guardado local (demo)
El sistema SHALL mostrar un estado visual de "Guardado local" mientras el
técnico edita checklist, notas, mediciones y observaciones, sin persistencia
real en IndexedDB en esta entrega.

#### Scenario: Edición sin conexión (demo)
- **WHEN** el técnico edita campos de ejecución sin conectividad
- **THEN** la UI indica "Guardado local" y los cambios se reflejan en pantalla

### Requirement: Captura y previsualización de evidencias fotográficas (demo)
El sistema SHALL permitir adjuntar fotos a la ejecución con previsualización
local y estados de carga simulados. Las fotos son recomendadas pero SHALL
NOT ser bloqueantes para `completar_trabajo` en `mvp-v1`.

#### Scenario: Foto adjuntada (demo)
- **WHEN** el técnico adjunta una foto válida
- **THEN** la foto se previsualiza localmente con estado de carga simulado

#### Scenario: Foto omitida
- **WHEN** el técnico completa el trabajo sin fotos
- **THEN** el sistema permite avanzar si se cumplen las demás puertas de
  `completar_trabajo`

### Requirement: Puerta a pendiente de conformidad
El sistema SHALL permitir `completar_trabajo` (`en_ejecucion` →
`pendiente_conformidad`) solo si: checklist al 100% (ítems `N/A` requieren
justificación/observación según reglas del dominio) y al menos una nota u
observación registrada. Mediciones obligatorias solo si el tipo de servicio
lo define (según contrato/modelo).

#### Scenario: Cumple puertas mínimas
- **WHEN** el técnico solicita completar el trabajo con checklist completo y
  al menos una nota/observación
- **THEN** el sistema permite la transición (sujeto a `estado_esperado` y
  permisos)

#### Scenario: No cumple checklist o falta nota
- **WHEN** el técnico solicita completar el trabajo sin checklist completo o
  sin nota/observación requerida
- **THEN** el sistema bloquea la acción con mensaje claro y no cambia el
  estado

### Requirement: Registro de conformidad como dato (demo)
El sistema SHALL permitir registrar conformidad vía `POST .../conformidad`
(o endpoint equivalente) con: firmante (nombre, cargo), comentario, resultado
(`conforme`, `conforme_con_observaciones`, `no_conforme`, `sin_firma`) y
firma como PNG en memoria del navegador. El registro de conformidad SHALL
NOT cambiar `estado_actual` de la OT por sí solo; el cierre lo realiza el
admin mediante transiciones de gestión.

#### Scenario: Registro de conformidad exitoso (demo)
- **WHEN** el técnico envía un payload de conformidad válido
- **THEN** el sistema registra el dato de conformidad y mantiene la OT en
  `pendiente_conformidad` hasta acción del admin

#### Scenario: Intento de usar conformidad para finalizar desde cliente técnico
- **WHEN** el flujo del técnico intenta finalizar la OT directamente como
  efecto de conformidad
- **THEN** el sistema no expone esa acción como finalización automática;
  la finalización ocurre solo por eventos de admin (según contrato)

### Requirement: Integridad de evidencia y trazabilidad
El sistema SHALL asociar evidencias (fotos, respuestas de checklist,
conformidad) a la ejecución y a la OT/equipo/técnico correspondientes, y
SHALL NOT permitir sobrescribir historial de estados desde la PWA.

#### Scenario: Historial inmutable desde cliente
- **WHEN** la PWA intenta modificar o eliminar entradas del historial de
  estados
- **THEN** la operación no está disponible y el backend mantiene el
  historial append-only
