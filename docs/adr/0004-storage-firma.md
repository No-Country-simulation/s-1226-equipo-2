# ADR-0004 — Fotos y firma en Supabase Storage

- **Estado:** aceptada; **no vigente en la entrega demo** (ver ADR-0006)
- **Fecha:** 2026-12-10
- **Decisión relacionada:** D9

> Nota (2026-12-19): en la demo la firma se captura en canvas y se mantiene como
> PNG en memoria/local del navegador; las fotos usan previsualización local. No hay
> bucket Supabase ni URLs firmadas hasta que se integre el backend Java.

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
