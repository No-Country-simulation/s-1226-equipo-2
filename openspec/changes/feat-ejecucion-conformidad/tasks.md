# Tasks: feat-ejecucion-conformidad

## 1. Ejecución
- [ ] 1.1 Cargar datos de ejecución/checklist desde API y renderizar UI
- [ ] 1.2 Mostrar estado "Guardado local" en la UI (autosave real con IndexedDB diferido)
- [ ] 1.3 Implementar edición de checklist (incl. N/A con justificación) y campos de texto/mediciones

## 2. Evidencias fotográficas
- [ ] 2.1 Selección/captura de fotos y previsualización local (compresión real diferida)
- [ ] 2.2 Registro según `POST .../evidencias` (o endpoint del contrato) con estados de carga/error simulados

## 3. Completar trabajo
- [ ] 3.1 Validar puertas en cliente (checklist 100% + ≥1 nota/obs)
- [ ] 3.2 Ejecutar `completar_trabajo` vía transición API y manejar errores/409

## 4. Conformidad
- [ ] 4.1 Formulario de conformidad (nombre, cargo, comentario, resultado)
- [ ] 4.2 Firma en canvas y generación de PNG
- [ ] 4.3 Envío a `POST .../conformidad` y confirmación en UI

## 5. Validación
- [ ] 5.1 Probar flujo completo: ejecución → completar → conformidad (online)
- [ ] 5.2 Verificar que conformidad no cambia estado
- [ ] 5.3 Ejecutar `openspec validate feat-ejecucion-conformidad --strict`