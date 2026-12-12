# ADR-0004 — Fotos y firma en Supabase Storage

- **Estado:** aceptada
- **Fecha:** 2026-12-10
- **Decisión relacionada:** D9

## Contexto

La evidencia (fotos de campo y firma del cliente) debe conservarse y ser visible
para el admin sin exponer archivos públicamente. El cliente puede estar sin señal.

## Decisión

- Bucket **privado** `evidencias` en Supabase Storage.
- Fotos: JPEG **comprimido en el navegador** (canvas) a máx. ~1280 px por lado antes de subir.
- Firma: **PNG** capturado en un `<canvas>` (Canvas API o `signature_pad`).
- Lectura mediante **URLs firmadas** temporales; nunca bucket público.
- Deduplicación por `sha256` + `Idempotency-Key` para reintentos de la cola.
- El archivo local permanece hasta que el servidor confirma la subida.

## Consecuencias

- El mock sirve archivos dummy con las mismas rutas y metadatos.
- Límite de tamaño y compresión son responsabilidad del cliente; el backend
  rechaza archivos fuera de política (`413`).
- La firma es **conformidad operativa**, no firma digital certificada.
