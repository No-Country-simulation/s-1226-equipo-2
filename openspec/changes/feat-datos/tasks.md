# Tasks: feat-datos

> Este change cubre la definición (DATOS-01 a DATOS-03). El resto del backlog (DATOS-04 a DATOS-15) está en `tasks/TASK-feat-datos.md`.

## 1. Alcance (DATOS-01)
- [x] 1.1 Crear `proposal.md`, `design.md`, `tasks.md` y `specs/datos/spec.md`
- [x] 1.2 Ejecutar `openspec validate feat-datos --strict`
- [ ] 1.3 Revisar el alcance con el TL y el equipo; registrar los comentarios en "Notas / bloqueos" de `tasks/TASK-feat-datos.md`
- [ ] 1.4 Aprobar con el TL las 7 propuestas de `design.md` (la 6 es opcional y la 7 es una contrapropuesta) y responder las 3 preguntas abiertas

## 2. Matriz de trazabilidad (DATOS-02)
- [x] 2.1 Mapear las 8 preguntas del brief a campos de `openapi.yaml` 0.2.1 y de `seed.json`
- [x] 2.2 Mapear los 7 dolores del brief a lo que cubre el MVP
- [x] 2.3 Documentar los supuestos del brief con una decisión propuesta
- [x] 2.4 Priorizar las brechas para el PR al contrato (entrada de DATOS-04)
- [ ] 2.5 Revisión del Product Engineer

## 3. Indicadores (DATOS-03)
- [x] 3.1 Definir 8 indicadores con pregunta, fórmula, universo, exclusiones, nivel de detalle, origen, responsable y estado de la meta
- [x] 3.2 Definir el expediente completo campo por campo (variantes estricta y MVP)
- [x] 3.3 Calcular la línea base sobre `contract/seed.json` con `docs/datos/scripts/kpis_seed.py`
- [ ] 3.4 Confirmar con el equipo la variante estricta del expediente completo (propuesta del analista)
- [ ] 3.5 Aprobación de la lista de indicadores por el equipo
