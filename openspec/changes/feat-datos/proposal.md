# Change: feat-datos

## Why
El criterio de éxito del reto es que cualquier OT tenga toda su información en un solo lugar (cliente, ubicación, equipo, técnico, estado, checklist, fotos, notas, conformidad e historial). Hoy nadie lo mide y no hay una definición acordada de "información completa". Además, varias preguntas del brief no tienen un dato en el contrato (`contract/openapi.yaml` 0.2.1): el estado actual del equipo, las fallas y componentes intervenidos o la fecha de creación de la OT. El reto no incluye un rol de datos; este change le da dueño, alcance y revisión a ese trabajo, alineado con el acuerdo vigente del equipo (ADR-0006: backend Java y demo con el adaptador `mock` sobre `contract/seed.json`).

## What Changes
- Documentar la matriz de trazabilidad brief → contrato → datos de demo, con brechas priorizadas y supuestos del brief (`docs/datos/matriz-trazabilidad.md`).
- Definir el diccionario de indicadores: pregunta que responde, fórmula sobre campos del contrato, universo, exclusiones, nivel de detalle, origen, responsable y estado de la meta (`docs/datos/metricas.md`).
- Calcular la línea base de los indicadores de forma reproducible sobre `contract/seed.json` (`docs/datos/scripts/kpis_seed.py`).
- Proponer por PR al contrato los campos que faltan para responder al brief (entrada de DATOS-04).
- Definir y automatizar controles de calidad sobre `contract/seed.json` y el estado del mock (DATOS-06, DATOS-07).
- Presentar los resultados de datos en la demo (DATOS-15).
- Registrar qué se adoptó y qué se descartó de la investigación externa (`docs/datos/consolidacion-fuentes.md`).
- Respaldar las propuestas con prototipos fuera del código compartido: datos de prueba, tabla de hechos, tablero, maqueta, memoria técnica y escenario de demo (`docs/datos/README.md`).

## Impact
- Affected specs: `datos`
- Affected docs/code (previsto): `docs/datos/*`; `contract/openapi.yaml` y `contract/seed.json` solo mediante PR aprobado; cálculo de indicadores con un script en `docs/datos/scripts/` o una función sobre el adaptador `mock`.
- Coordinación: `feat-foundations` (adaptador mock), `feat-ejecucion-conformidad` (evidencia y expediente), `feat-admin-ots` (detalle y acciones de gestión), integrante del backend Java (paridad de campos).
- Dependencias: `contract/openapi.yaml` 0.2.1, `contract/seed.json`, ADR-0006, `Decisiones-MVP.md` (§3 reglas de negocio, §5 fuera del MVP), `FieldFlow-MVP.md` (§8 guion de demo).

## Out of Scope
- Modelos predictivos, agentes o inteligencia artificial dentro del MVP (incluidos LangGraph y GraphRAG). La memoria técnica del equipo existe solo como prototipo de recuperación, sin modelo de lenguaje y fuera del código compartido.
- Data warehouse, herramientas pagas o tableros dentro de la app sin acuerdo del equipo.
- Recurrencias y mantenimiento preventivo programado (RF-09, post-MVP).
- GPS, códigos QR, firma digital certificada e integración con ERP o costos.
- Entrevistas o auditoría de registros de una empresa real: el reto es una simulación, así que los supuestos se tratan como supuestos de diseño.
- Cambiar reglas de negocio sin pasar por el contrato.

## Acceptance (resumen)
- La matriz cubre las 8 preguntas y los 7 dolores del brief, y cada brecha tiene una decisión propuesta.
- Cada indicador tiene una definición calculable con campos del contrato y su línea base sobre `seed.json`.
- El "expediente completo" está definido campo por campo y el equipo aprobó la variante propuesta (estricta: foto obligatoria cuando el tipo de servicio la requiere).
- `openspec validate feat-datos --strict` pasa.
