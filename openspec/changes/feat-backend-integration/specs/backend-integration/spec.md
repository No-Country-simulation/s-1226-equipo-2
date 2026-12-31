# Capability: backend-integration

## ADDED Requirements

### Requirement: Configuración de modo de API
El sistema SHALL permitir seleccionar el origen de datos de la PWA mediante `API_MODE=mock|remote`. En modo `remote`, el sistema SHALL usar `API_BASE_URL` para construir la URL upstream del backend Java bajo el prefijo `/api/v1`.

#### Scenario: Modo mock activo
- **WHEN** `API_MODE` es `mock` (o no está definido)
- **THEN** los handlers `/api/v1/*` resuelven usando el adaptador mock existente y el seed local, sin requerir backend Java

#### Scenario: Modo remote activo con base configurada
- **WHEN** `API_MODE=remote` y `API_BASE_URL` apunta al backend Java
- **THEN** los handlers `/api/v1/*` reenvían la operación al backend Java bajo `/api/v1` y devuelven la respuesta del backend

#### Scenario: Modo remote sin configuración válida
- **WHEN** `API_MODE=remote` y falta `API_BASE_URL`
- **THEN** el sistema responde con error de configuración claro (no 200) sin exponer detalles sensibles

### Requirement: Proxy same-origin al backend Java
El sistema SHALL actuar como BFF/proxy same-origin: el navegador consume `/api/v1/*` en el origen de Next y Next reenvía la solicitud al backend Java preservando semántica HTTP.

#### Scenario: Reenvío de request JSON
- **WHEN** una solicitud autenticada a `/api/v1/*` incluye body JSON y headers relevantes (incluyendo `Cookie` e `Idempotency-Key` cuando aplique)
- **THEN** el proxy reenvía método, ruta, query, headers relevantes y body al backend Java y retorna el status y body de la respuesta upstream

#### Scenario: Reenvío de evidencia multipart
- **WHEN** una solicitud autenticada envía evidencia como `multipart/form-data` a `/api/v1/ejecuciones/{ejecucion_id}/evidencias`
- **THEN** el proxy reenvía el cuerpo multipart al backend preservando el `Content-Type` (boundary) y la `Idempotency-Key`, y retorna la respuesta upstream

#### Scenario: Preservación de errores del contrato
- **WHEN** el backend Java responde con error (por ejemplo 400, 401, 403, 404, 409)
- **THEN** el proxy preserva el status HTTP y el cuerpo de error (`codigo`, `mensaje`, `estado_actual` cuando corresponda) sin remapearlo a un error genérico

### Requirement: Autenticación remota con cookie de sesión del backend
En modo `remote`, el sistema SHALL delegar autenticación al backend Java y SHALL propagar la cookie de sesión `fieldflow_session` emitida por Java.

#### Scenario: Login remoto exitoso
- **WHEN** un usuario envía credenciales válidas a `POST /api/v1/auth/login` en modo `remote`
- **THEN** el sistema reenvía la autenticación al backend, retorna el perfil/sesión de la respuesta y propaga al navegador el `Set-Cookie` `fieldflow_session` emitido por Java

#### Scenario: Logout remoto
- **WHEN** un usuario autenticado solicita `POST /api/v1/auth/logout` en modo `remote`
- **THEN** el sistema reenvía la solicitud con la cookie de sesión al backend, invalida la sesión y propaga la expiración de cookie al navegador

#### Scenario: Consulta de sesión remota
- **WHEN** el cliente solicita `GET /api/v1/auth/me` en modo `remote` con una cookie de sesión válida
- **THEN** el sistema reenvía la solicitud al backend y retorna el perfil autenticado

#### Scenario: No emisión de cookie HMAC local en remoto
- **WHEN** `API_MODE=remote`
- **THEN** el sistema no genera ni valida la sesión mediante firma HMAC local (`FF_SESSION_SECRET`) para autenticar requests remotas; la fuente de verdad es la sesión del backend Java

### Requirement: Resolución de sesión y guardas por rol en modo remoto
El sistema SHALL resolver el perfil de sesión de forma compatible con el modo activo y SHALL mantener el control de acceso por rol en rutas protegidas.

#### Scenario: Guardia server-side en remoto con sesión válida
- **WHEN** un usuario con sesión Java válida navega a una ruta protegida del rol correspondiente
- **THEN** la guarda server-side obtiene el perfil desde el backend (`/auth/me`) y permite el acceso

#### Scenario: Guardia server-side en remoto sin sesión
- **WHEN** un usuario sin sesión válida navega a una ruta protegida en modo `remote`
- **THEN** la guarda redirige a la pantalla de login correspondiente

#### Scenario: Compatibilidad de modo mock
- **WHEN** `API_MODE=mock`
- **THEN** la resolución de sesión y las guardas mantienen el comportamiento actual basado en la cookie firmada localmente

### Requirement: Paridad funcional de endpoints MVP en modo remoto
El sistema SHALL soportar en modo `remote` los endpoints MVP usados por la PWA, manteniendo el contrato de `contract/openapi.yaml`.

#### Scenario: Operaciones de OTs y transiciones
- **WHEN** un usuario autenticado consulta o muta OTs (`/me/ots`, `/ots`, `/ots/{id}`, `/ots/{id}/transiciones`)
- **THEN** el sistema proxy delega al backend Java y la UI recibe respuestas equivalentes al contrato (incluyendo 403 por rol y 409 por conflicto de estado)

#### Scenario: Ejecución, evidencia y conformidad
- **WHEN** un usuario autorizado registra ejecución, sube evidencia o registra conformidad
- **THEN** el sistema proxy delega al backend Java, incluyendo idempotencia cuando el cliente envía `Idempotency-Key`, y retorna la respuesta del contrato

#### Scenario: Endpoints de sync y health
- **WHEN** el cliente consume `/health` o endpoints `/sync/*`
- **THEN** el sistema responde en modo remoto de forma explícita y compatible con el contrato/comportamiento esperado por la PWA
