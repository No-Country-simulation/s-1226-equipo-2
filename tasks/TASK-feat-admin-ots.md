# Tarea: feat-admin-ots (Asignable)

## Asignado a
- Nombre/handle: ____________________
- Fecha inicio: ____________________
- Fecha objetivo: ___________________

## Objetivo
Implementar la experiencia admin mínima: crear/asignar OTs, revisar evidencia/historial y ejecutar acciones de gestión para cerrar el ciclo de la demo.

## Change OpenSpec
- `openspec/changes/feat-admin-ots/`
  - `proposal.md`, `design.md`, `tasks.md`
  - `specs/admin-ots/spec.md`

## Referencias obligatorias
- `README.md` (sección OpenSpec)
- `contract/openapi.yaml`
- `Decisiones-MVP.md` (D7, D11, D21–D24)
- `FieldFlow-MVP.md` §4 (alcance admin)
- `design/wireframes-mvp.md` (pantallas A1–A3)

## Dependencias
- `feat-auth` (rol admin y guardas).
- Backend/RPC y contrato para transiciones/acciones de gestión.

## Alcance (resumen)
- Rutas/layout admin protegidos.
- Listado mínimo + crear OT + asignar técnico (solapamiento con feedback).
- Detalle admin: evidencia, conformidad/firma, historial, acciones (`finalizar`, `cierre_sin_firma`+motivo, etc. según contrato), manejo `estado_esperado` y `409`.

## Fuera de alcance
- CRUD completo de catálogos (usar seed).
- Dashboards/reportes/recurrencias.

## Entregables esperados
- Flujo admin crear → asignar → revisar → cerrar/reprogramar/cancelar según reglas.
- Modales/formularios con motivo obligatorio donde aplique.
- Confirmaciones en acciones críticas.

## Definición de hecho (DoD)
> Backend (fase 2026-12-26): cubre `GET/POST /ots` con solapamiento 409 y eventos de gestión (motivos). Ítems de UI dependen del front.
- [ ] Admin crea OT y asigna técnico con validación de solapamiento visible. *(backend ✓: crear/asignar + 409 `agenda_conflicto`; falta feedback UI)*
- [x] Admin puede ejecutar acciones de gestión permitidas con motivos correctos. *(backend ✓ 2026-12-26)*
- [x] No se exponen acciones de campo del técnico al admin (según política del MVP). *(backend ✓: 403 `prohibido`)*
- [x] `openspec validate feat-admin-ots --strict` pasa.

## Notas / bloqueos
- (Completar durante la tarea)