# ADR-0001 — Contrato OpenAPI versionado como fuente de verdad

- **Estado:** aceptada
- **Fecha:** 2026-12-10
- **Decisión relacionada:** D4

## Contexto

El MVP lo construye un solo desarrollador y el backend final (Supabase) se adopta
después. Sin un contrato escrito, la PWA (técnico y admin) se codifica contra
supuestos distintos y la migración al backend real genera retrabajo.

## Decisión

`contract/openapi.yaml` (OpenAPI 3.1) es la **fuente de verdad** de la API.
`contract/seed.json` define el dataset de demo. El mock implementa el contrato y
se reemplaza por Supabase sin cambiar rutas, payloads ni códigos de error.

Reglas del contrato:

- snake_case en campos y códigos de estado.
- Fechas ISO-8601 UTC.
- Transiciones como comando con `estado_esperado` → `409` si no coincide.
- `Idempotency-Key` en comandos.

## Consecuencias

- Cambios de API se hacen primero en `openapi.yaml` y luego en mock/backend.
- Supabase replica el contrato con `contract/schema.sql` + la RPC `transicionar_ot`.
- Se puede generar un cliente TypeScript desde el contrato o validar respuestas del mock con el mismo archivo.
