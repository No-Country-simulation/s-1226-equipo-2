# FieldFlow API — colección Bruno

Colección de humo para el backend Java (`contract/openapi.yaml` 0.2.2).

## Requisitos

- Stack levantado: `docker compose up -d --build` (backend en `http://localhost:8080`)
- Bruno CLI: `npm i -g @usebruno/cli`

## Ejecutar

```bash
cd api
npx --yes @usebruno/cli run --env local
```

> Las claves `Idempotency-Key` son fijas y la secuencia avanza estados de la misma OT.
> **Antes de cada corrida usar DB fresca**:
> - Bash: `docker compose down -v && docker compose up -d --build`
> - PowerShell: `docker compose down -v; docker compose up -d --build`
> (con DB persistida el replay de idempotencia devuelve respuestas congeladas y la corrida falla en 19).

Requests en `smoke/` con orden fijo (`seq`) porque comparten el cookie jar:

| # | Request | Esperado |
|---|---|---|
| 01 | `GET /auth/me` sin sesión | 401 `no_autorizado` |
| 02 | `GET /ots` sin sesión | 401 |
| 03 | `POST /auth/login` admin | 200 + cookie `fieldflow_session` + `rol=admin` |
| 04 | `GET /auth/me` con sesión | 200 perfil admin |
| 05 | `GET /ots` admin | 200 lista con `codigo`/`estado` |
| 06 | `POST /auth/logout` | 204 |
| 07 | `GET /auth/me` tras logout | 401 |
| 08 | `POST /auth/login` técnico | 200 + `rol=tecnico` |
| 09 | `GET /ots` técnico | 403 `prohibido` |
| 10 | password mala | 401 `no_autorizado` |
| 11 | campos inválidos | 400 `solicitud_invalida` |
| 12 | `GET /health` público | 200 `{status:"ok"}` |
| 13 | `POST /auth/login` admin | 200 (restaura sesión admin) |
| 14 | `GET /ots` | 200 ≥3 OTs |
| 15 | `GET /ots?estado=en_ejecucion` | 200 todas `en_ejecucion` |
| 16 | `GET /ots/{id}` seed | 200 `OT-2026-0001` + detalle |
| 17 | `POST /ots` crear | 201 `pendiente` + `otNueva` en env |
| 18 | `POST .../transiciones` `asignar` | 200 `asignada` |
| 19 | `iniciar_viaje` con admin | 403 `prohibido` |
| 20 | `POST /auth/login` técnico | 200 `rol=tecnico` |
| 21 | `iniciar_viaje` técnico dueño | 200 `en_camino` |
| 22 | `iniciar_trabajo` | 200 `en_ejecucion` + `ejecucionId` en env |
| 23 | `PATCH /ejecuciones/{id}` | 200 notas + checklist |
| 24 | `POST .../evidencias` multipart | 201 `url_firmada` |
| 25 | conformidad con técnico | 403 `prohibido` |
| 26 | `GET /sync/cambios` | 501 `no_implementado` |
| 27 | `POST /sync/cambios/{id}/reintentar` | 404 `no_encontrado` |
| 28 | `POST /auth/login` admin | 200 (restaura admin) |
| 29 | conformidad OT `en_ejecucion` | 409 `conformidad_conflicto` + `estado_actual` |
| 30 | `POST /auth/login` técnico | 200 `rol=tecnico` |
| 31 | `GET /me/ots` | 200 incluye `otNueva` |
| 32 | `GET /evidencias/{id}` | 200 `image/jpeg` + `nosniff` |
| 33 | `PATCH /ejecuciones/{id}` | 200 checklist 100% completo |
| 34 | `completar_trabajo` | 200 `pendiente_conformidad` |
| 35 | transición con `estado_esperado` viejo | 409 `estado_conflicto` |
| 36 | `POST /auth/login` admin | 200 `rol=admin` |
| 37 | `POST .../conformidad` (`conforme`) | 201 `firma_url` + `conformidadId` |
| 38 | `GET /conformidades/{id}/firma` | 200 `image/png` + `nosniff` |
| 39 | `finalizar` OT | 200 `finalizada` |
| 40 | `GET /equipos/{id}/historial` | 200 `items` ordenados DESC |
| 41 | `GET /equipos/{id}/historial` (404) | 404 `no_encontrado` |

Credenciales demo (públicas en `contract/README.md`):
`admin@fieldflow.demo` / `FieldFlow123!`
