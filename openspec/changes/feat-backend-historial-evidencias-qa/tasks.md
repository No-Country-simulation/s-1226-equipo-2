# Tasks — feat-backend-historial-evidencias-qa

## 1. Historial de equipo
- [x] 1.1 Agregar consulta paginada con `@EntityGraph` en `backend/src/main/java/com/fieldflow/backend/ot/HistorialRepository.java`
- [x] 1.2 Crear `HistorialEquipoItemDto`, `PaginaHistorialEquipoDto`, `EquipoService` y `EquipoController` en `com.fieldflow.backend.catalogo`

## 2. Descarga segura de evidencias y firmas
- [x] 2.1 Agregar `leer(String)` con guarda anti path-traversal en `AlmacenEvidencias.java`
- [x] 2.2 Implementar `descargar(...)` en `EvidenciaService.java` y `GET /evidencias/{evidenciaId}` en `EvidenciaController.java`
- [x] 2.3 Alinear `firma_url` a `/api/v1/conformidades/{id}/firma` en `ConformidadService.java` y `EjecucionMapper.java` e implementar `GET /conformidades/{conformidadId}/firma`

## 3. Hardening idempotencia y configuración
- [x] 3.1 Validar colisión de `ejecucionId` en replay de idempotencia (`EjecucionService` y `ConformidadService`)
- [x] 3.2 Configurar multipart (11MB/12MB), `app.evidencias.dir` y `APP_LOG_LEVEL` en `application.yml`, y `target/test-evidencias` en `src/test/resources/application.yml`

## 4. Docker y Docker Compose
- [x] 4.1 Ejecutar con usuario no-root `fieldflow` en `backend/Dockerfile`
- [x] 4.2 Agregar volumen `evidencias_data` y `healthcheck` en `docker-compose.yml`

## 5. QA: Tests Java y Bruno E2E
- [x] 5.1 Crear `EquipoControllerTest.java`
- [x] 5.2 Ampliar `EvidenciaControllerTest.java`, `ConformidadControllerTest.java` y `EjecucionControllerTest.java`
- [x] 5.3 Ampliar `ContractComplianceTest.java` para validar `PaginaHistorialEquipo`, `Ejecucion`, `Evidencia`, `Conformidad` y flujo hasta `finalizada`
- [x] 5.4 Actualizar `api/smoke/24-evidencia-multipart.bru`, crear `api/smoke/30..41` y actualizar `api/README.md`

## 6. Verificación y entrega
- [x] 6.1 Ejecutar `.\mvnw.cmd test` (91/91 tests en verde)
- [ ] 6.2 Levantar `docker compose down -v; docker compose up -d --build` y validar `healthy` (pendiente en entorno con Docker Desktop)
- [ ] 6.3 Ejecutar Bruno CLI (`01..41`) con 0 fallos sobre el stack Docker
- [x] 6.4 Ejecutar `openspec validate feat-backend-historial-evidencias-qa --strict`
