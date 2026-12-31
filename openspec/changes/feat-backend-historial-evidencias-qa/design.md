# Technical Design — feat-backend-historial-evidencias-qa

## 1. Historial de equipo (`GET /api/v1/equipos/{equipo_id}/historial`)
- Consulta paginada en `HistorialRepository` con `@EntityGraph(attributePaths = {"ot", "actor"})` para evitar consultas N+1.
- Validación previa de existencia en `EquipoRepository.existsById(equipoId)` → `404 no_encontrado`.
- Validación de paginación: `page >= 1` (default `1`), `1 <= page_size <= 100` (default `10`) → `400 solicitud_invalida`.
- Mapeo a `HistorialEquipoItemDto` con `@JsonInclude(NON_NULL)` para omitir `tecnico` cuando `actor == null` (requerido por JSON Schema de `openapi.yaml`).

## 2. Descarga segura de evidencias y firmas
- `AlmacenEvidencias.leer(String storagePath)` normaliza `raiz` y `destino` con `.toAbsolutePath().normalize()` y rechaza cualquier ruta fuera de `raiz` (anti path-traversal).
- `GET /api/v1/evidencias/{evidenciaId}` valida que el usuario sea `ADMIN` o técnico con asignación activa en la OT dueña de la ejecución (anti-IDOR), y devuelve los bytes con `Content-Type` almacenado, `Cache-Control: private, max-age=300` y `X-Content-Type-Options: nosniff`.
- `GET /api/v1/conformidades/{conformidadId}/firma` aplica las mismas guardas y devuelve `image/png`; `firma_url` se alinea a `/api/v1/conformidades/{id}/firma` en `ConformidadService` y `EjecucionMapper`.

## 3. Idempotencia y límites multipart
- `EjecucionService.actualizar` y `ConformidadService.registrar` validan en replay que el `ejecucionId` de la respuesta cacheada coincida con el `ejecucionId` de la petición; de lo contrario lanzan `IdempotenciaConflictoException` (`409`).
- `application.yml` sube `spring.servlet.multipart.max-file-size` a `11MB` y `max-request-size` a `12MB` para que `EvidenciaService` evalúe el límite exacto de `10MB`.

## 4. Docker y QA
- `backend/Dockerfile` ejecuta la JVM como usuario no-root `fieldflow` con `/app/var/evidencias` escribible.
- `docker-compose.yml` monta el volumen `evidencias_data:/app/var/evidencias` y agrega `healthcheck` sobre `http://localhost:8080/api/v1/health`.
- `api/smoke/` agrega los pasos `30..41` para cubrir checklist completo, descarga de evidencia, `completar_trabajo`, `409 estado_conflicto`, conformidad con PNG, descarga de firma, `finalizar` e historial del equipo.
