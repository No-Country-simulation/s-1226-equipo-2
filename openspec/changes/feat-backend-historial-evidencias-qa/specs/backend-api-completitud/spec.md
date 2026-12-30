# Spec Delta

## Purpose

Completar la cobertura del contrato OpenAPI 0.2.2 en el backend Java de FieldFlow con el historial paginado por equipo, descarga segura de evidencias y firmas, consistencia de idempotencia por recurso, persistencia Docker y pruebas end-to-end en Bruno.

## ADDED Requirements

### Requirement: Consulta paginada de historial por equipo
El endpoint `GET /api/v1/equipos/{equipo_id}/historial` SHALL devolver el historial de eventos de las OTs asociadas al equipo indicado, ordenado del más reciente al más antiguo y paginado según `page` (default 1) y `page_size` (default 10, máx. 100), cumpliendo el schema `PaginaHistorialEquipo`.

#### Scenario: Consulta exitosa por usuario autenticado
- **WHEN** un usuario autenticado (`admin` o `tecnico`) solicita `GET /api/v1/equipos/{equipo_id}/historial` para un equipo existente
- **THEN** el sistema responde HTTP `200` con `items` ordenados por fecha descendente, `page`, `page_size` y `total`

#### Scenario: Equipo inexistente
- **WHEN** un usuario autenticado solicita el historial de un `equipo_id` inexistente
- **THEN** el sistema responde HTTP `404` con `codigo = "no_encontrado"`

#### Scenario: Parámetros de paginación inválidos
- **WHEN** la solicitud envía `page < 1` o `page_size < 1` o `page_size > 100`
- **THEN** el sistema responde HTTP `400` con `codigo = "solicitud_invalida"`

### Requirement: Descarga autenticada y autorizada de evidencias y firmas
El backend SHALL servir los binarios de fotos de evidencia en `GET /api/v1/evidencias/{evidencia_id}` y las firmas de conformidad en `GET /api/v1/conformidades/{conformidad_id}/firma` únicamente a usuarios `admin` o técnicos con asignación activa en la OT correspondiente, protegiendo el almacenamiento contra path traversal y respondiendo con `X-Content-Type-Options: nosniff`.

#### Scenario: Descarga autorizada de evidencia fotográfica
- **WHEN** el técnico asignado o un administrador solicita `GET /api/v1/evidencias/{evidencia_id}`
- **THEN** el sistema responde HTTP `200` con los bytes exactos de la imagen, su `Content-Type` y el header `X-Content-Type-Options: nosniff`

#### Scenario: Bloqueo de descarga a técnico no asignado
- **WHEN** un técnico sin asignación activa en la OT solicita `GET /api/v1/evidencias/{evidencia_id}` o `GET /api/v1/conformidades/{conformidad_id}/firma`
- **THEN** el sistema responde HTTP `403` con `codigo = "prohibido"`

### Requirement: Consistencia de Idempotency-Key entre ejecuciones distintas
Los endpoints `PATCH /api/v1/ejecuciones/{ejecucion_id}` y `POST /api/v1/ejecuciones/{ejecucion_id}/conformidad` SHALL rechazar con HTTP `409` (`idempotencia_conflicto`) la reutilización de una `Idempotency-Key` ya asociada a una ejecución distinta.

#### Scenario: Reutilización de clave en otra ejecución
- **WHEN** se envía la misma `Idempotency-Key` previamente registrada para la ejecución A hacia una ejecución B distinta
- **THEN** el sistema responde HTTP `409` con `codigo = "idempotencia_conflicto"`

### Requirement: Persistencia de evidencias y salud de contenedores en Docker
El stack de `docker-compose.yml` y `backend/Dockerfile` SHALL ejecutar el backend como usuario sin privilegios, persistir `/app/var/evidencias` en un volumen nombrado y exponer un `healthcheck` sobre `/api/v1/health`.

#### Scenario: Reinicio del contenedor backend conserva evidencias
- **WHEN** se sube una evidencia y se reinicia el servicio `backend` con `docker compose restart backend`
- **THEN** el contenedor vuelve a estado `healthy` y la evidencia sigue descargable con HTTP `200`
