# Design: feat-ejecucion-conformidad

## Context
- Fuente de verdad: `contract/openapi.yaml`, `Decisiones-MVP.md` (D7, D9, D10, D14, D25), `FieldFlow-MVP.md` §8.5.

## Decisions
- Checklist: usar snapshot asociado a la ejecución según contrato/RPC (no editar plantilla en MVP).
- Fotos: compresión en cliente (JPEG, objetivo ≤ ~1280 px lado) antes de subir; fotos recomendadas, no bloqueantes para `completar_trabajo`.
- Firma: generar PNG desde canvas; enviar según contrato (nunca persistir base64 en BD desde cliente como fuente final).
- Conformidad: `POST .../conformidad` registra dato únicamente.

## UI (previsto)
- Pantalla Ejecución: checklist interactivo, campos de notas/mediciones/observaciones, uploader de fotos con estados.
- Pantalla Conformidad: resumen, datos firmante, resultado, canvas firma, confirmación.

## Validaciones (cliente + servidor)
- Cliente: habilitar “Completar trabajo” solo si checklist 100% y hay ≥1 nota/observación; N/A requiere justificación.
- Servidor: fuente de verdad para reglas finales (respetar respuestas del API).

## Risks
- Tamaño/subida de fotos en campo → compresión y feedback de progreso.
- Diferencias de formato de firma entre plataformas → probar en Android Chrome.