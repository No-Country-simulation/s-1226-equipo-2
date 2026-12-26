# Tasks: feat-admin-ots

## 1. UI base admin
- [x] 1.1 Layout/rutas admin protegidas
- [x] 1.2 Pantalla listado OTs (mínimo) + navegación a detalle

## 2. Crear y asignar
- [x] 2.1 Formulario crear OT (campos del contrato)
- [x] 2.2 Flujo asignar técnico con validación de solapamiento y feedback

## 3. Detalle y acciones
- [x] 3.1 Vista detalle con evidencia, conformidad/firma, historial
- [x] 3.2 Implementar acciones: finalizar, cierre sin firma (motivo), rechazo (si aplica), reprogramar (motivo), cancelar (motivo), movimientos según contrato
- [x] 3.3 Manejo de `estado_esperado` y errores (409, validaciones)

## 4. Validación
- [x] 4.1 Probar creación → asignación → (simular avance técnico) → cierre admin
- [x] 4.2 Probar cancelación desde `pendiente_conformidad` con motivo
- [x] 4.3 Ejecutar `openspec validate feat-admin-ots --strict`