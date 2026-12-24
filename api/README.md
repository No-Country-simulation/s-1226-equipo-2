# FieldFlow API — colección Bruno

Colección de humo para el backend Java (`contract/openapi.yaml` 0.2.1).

## Requisitos

- Stack levantado: `docker compose up -d --build` (backend en `http://localhost:8080`)
- Bruno CLI: `npm i -g @usebruno/cli`

## Ejecutar

```bash
cd api
bru run --env local
```

Requests en `smoke/` con orden fijo (`seq`) porque comparten el cookie jar:

| # | Request | Esperado |
|---|---|---|
| 01 | `GET /auth/me` sin sesión | 401 `no_autorizado` |
| 02 | `GET /ots` sin sesión | 401 |
| 03 | `POST /auth/login` admin | 200 + cookie `fieldflow_session` + `rol=admin` |
| 04 | `GET /auth/me` con sesión | 200 perfil admin |
| 05 | `GET /ots` admin | 404 (autorizado; endpoint aún no existe) |
| 06 | `POST /auth/logout` | 204 |
| 07 | `GET /auth/me` tras logout | 401 |
| 08 | `POST /auth/login` técnico | 200 + `rol=tecnico` |
| 09 | `GET /ots` técnico | 403 `prohibido` |
| 10 | password mala | 401 `no_autorizado` |
| 11 | campos inválidos | 400 `solicitud_invalida` |

Credenciales demo (públicas en `contract/README.md`):
`admin@fieldflow.demo` / `FieldFlow123!`
