# Capability: datos

## ADDED Requirements

### Requirement: Trazabilidad del brief a los datos
El proyecto SHALL mantener en `docs/datos/matriz-trazabilidad.md` la relación entre cada pregunta y cada dolor del brief y los campos de `contract/openapi.yaml` que los responden, SHALL marcar como brecha lo que no tenga dato y SHALL asignar a cada brecha una decisión (asumir, proponer al contrato, dejar fuera del MVP o preguntar al equipo).

#### Scenario: Pregunta cubierta por el contrato
- **WHEN** una pregunta del brief se responde con campos existentes del contrato
- **THEN** la matriz registra esos campos con el estado "cubre"

#### Scenario: Pregunta sin dato en el contrato
- **WHEN** una pregunta del brief no tiene ningún campo que la responda
- **THEN** la matriz la marca como brecha y registra una decisión propuesta

### Requirement: Diccionario de indicadores
El proyecto SHALL definir cada indicador en `docs/datos/metricas.md` con la pregunta de gestión que responde, su fórmula sobre campos del contrato, universo, exclusiones, nivel de detalle, origen del dato, responsable y estado de la meta, y SHALL NOT fijar metas numéricas sin línea base, salvo el expediente completo de las OTs de la demo.

#### Scenario: Indicador sin línea base suficiente
- **WHEN** un indicador no tiene datos suficientes para una línea base
- **THEN** su meta queda registrada como "por definir tras línea base"

#### Scenario: Indicador que depende de un campo inexistente
- **WHEN** la fórmula de un indicador requiere un campo que no existe en el contrato
- **THEN** el indicador referencia la brecha de la matriz y declara su cálculo como aproximado o diferido

### Requirement: Expediente completo de la OT
El sistema SHALL permitir determinar, para cada OT finalizada, si su expediente está completo según la definición campo por campo de `docs/datos/metricas.md`, usando solo datos que expone `/api/v1`.

#### Scenario: OT finalizada con todos los elementos
- **WHEN** una OT finalizada tiene cliente, sede, equipo, tipo de servicio, descripción, técnico dueño, evento de cierre en el historial, checklist completo, al menos una nota u observación y conformidad registrada
- **THEN** su expediente se considera completo en la variante MVP

#### Scenario: OT finalizada sin foto cuando el tipo de servicio la requiere
- **WHEN** una OT finalizada cuyo tipo de servicio tiene `requiere_foto = true` no tiene ninguna foto como evidencia
- **THEN** su expediente se considera incompleto en la variante estricta

#### Scenario: Elemento que no aplica a la OT
- **WHEN** un elemento del expediente no aplica a la OT, como la foto en un tipo de servicio que no la requiere o la firma cuando el resultado es `sin_firma`
- **THEN** ese elemento se marca como "no aplica" y no cuenta como pendiente

### Requirement: Cambios de datos por contrato
Todo campo nuevo propuesto por el trabajo de datos SHALL entrar mediante un PR a `contract/openapi.yaml`, con su reflejo en `contract/seed.json` y en el adaptador `mock` en el mismo PR, y SHALL NOT agregarse directamente en el código de la PWA.

#### Scenario: Campo aceptado por el equipo
- **WHEN** el equipo aprueba un campo propuesto
- **THEN** el mismo PR actualiza el contrato, el seed y el mock, y la matriz cambia esa brecha a "cubre"

#### Scenario: Campo postergado o descartado
- **WHEN** el equipo posterga o descarta un campo propuesto
- **THEN** la matriz registra la decisión y su motivo

### Requirement: Cálculo reproducible de indicadores
Los indicadores SHALL calcularse con un procedimiento reproducible sobre los datos de la demo, usando una fecha de referencia tomada de los propios datos y no del reloj del sistema.

#### Scenario: Recalcular la línea base
- **WHEN** se ejecuta el cálculo dos veces sobre el mismo `contract/seed.json`
- **THEN** ambos resultados son idénticos
