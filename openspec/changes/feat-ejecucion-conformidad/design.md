# Design: feat-ejecucion-conformidad

## Context
- Fuente de verdad: `contract/openapi.yaml` 0.2.1, `Decisiones-MVP.md` (D7, D9, D10, D14, D25), `FieldFlow-MVP.md` §8.5, ADR-0006.
- Alcance demo: sin IndexedDB, sin compresión/Storage reales; los estados de guardado y carga se simulan en la UI.

## Decisions
- Checklist: usar snapshot asociado a la ejecución desde el seed/API (no editar plantilla en MVP).
- Fotos: en la demo se previsualizan desde el archivo local con estados de carga simulados; fotos recomendadas, no bloqueantes para `completar_trabajo`. La compresión y subida reales se difieren.
- Firma: generar PNG desde canvas y conservarlo en memoria/local del navegador en la demo; nunca persistir base64 en BD desde el cliente como fuente final.
- Conformidad: `POST .../conformidad` registra dato únicamente; no cambia el estado de la OT.

## UI (previsto)
- Pantalla Ejecución: checklist interactivo, campos de notas/mediciones/observaciones, uploader de fotos con estados.
- Pantalla Conformidad: resumen, datos firmante, resultado, canvas firma, confirmación.

## Validaciones (cliente + servidor)
- Cliente: habilitar “Completar trabajo” solo si checklist 100% y hay ≥1 nota/observación; N/A requiere justificación.
- Servidor: fuente de verdad para reglas finales (respetar respuestas del API).

## Risks
- Tamaño/subida de fotos en campo → compresión y feedback de progreso.
- Diferencias de formato de firma entre plataformas → probar en Android Chrome.