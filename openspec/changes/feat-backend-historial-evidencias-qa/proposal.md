# Proposal

## Why

El backend Java (`backend/`) implementa casi todo el contrato `contract/openapi.yaml` (v0.2.2), pero presenta brechas operativas y de QA que impiden cerrar el flujo end-to-end contra el contrato real: falta el endpoint `GET /equipos/{equipo_id}/historial`, las URLs de evidencias y firmas (`url_firmada`, `firma_url`) no tienen endpoint de descarga (404), el límite multipart default de Spring (1 MB) bloquea archivos válidos menores a 10 MB, la reutilización de `Idempotency-Key` en otra ejecución no devuelve `409`, el contenedor Docker no persiste evidencias ni define healthcheck, y la colección Bruno se detiene en estado `en_ejecucion`.

## What Changes

- Implementar `GET /api/v1/equipos/{equipo_id}/historial` (paginado, orden descendente, roles autenticados).
- Implementar `GET /api/v1/evidencias/{evidenciaId}` y `GET /api/v1/conformidades/{conformidadId}/firma` con control de acceso por OT y protección contra path traversal.
- Agregar guarda `409 idempotencia_conflicto` al reutilizar `Idempotency-Key` en otra ejecución (`PATCH /ejecuciones/{id}` y `POST /ejecuciones/{id}/conformidad`).
- Alinear `spring.servlet.multipart` (11 MB / 12 MB) y parametrizar `app.evidencias.dir` y `logging.level`.
- Endurecer `backend/Dockerfile` (usuario no-root) y `docker-compose.yml` (volumen `evidencias_data` + `healthcheck`).
- Ampliar tests JUnit/MockMvc, validación OpenAPI en `ContractComplianceTest` y la suite smoke de Bruno (`30..41`) hasta el cierre `finalizada`.

## Capabilities

### New Capabilities
- `backend-api-completitud`: Historial paginado por equipo, descarga segura de evidencias y firmas, consistencia de idempotencia por recurso, persistencia Docker y verificación smoke end-to-end.

### Modified Capabilities
<!-- No se alteran contratos existentes ni reglas de transición definidas en openspec/specs/. -->

## Impact

- **Backend**: `catalogo/`, `evidencia/`, `conformidad/`, `ejecucion/`, `ot/HistorialRepository.java`, `application.yml`, `Dockerfile`.
- **Infra local**: `docker-compose.yml`.
- **QA**: `backend/src/test/...` y `api/smoke/24,30..41` + `api/README.md`.
