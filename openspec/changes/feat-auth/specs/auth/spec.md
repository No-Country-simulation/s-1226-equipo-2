# Capability: auth

## ADDED Requirements

### Requirement: Inicio de sesión con credenciales
El sistema SHALL permitir al usuario iniciar sesión con email y contraseña mediante el flujo definido por el contrato (`POST /auth/login` o equivalente en `contract/openapi.yaml`) y establecer una sesión autenticada.

#### Scenario: Login exitoso como técnico
- **WHEN** un usuario con rol `tecnico` envía credenciales válidas
- **THEN** el sistema crea una sesión válida y permite acceder a rutas del grupo `(tecnico)`

#### Scenario: Login exitoso como admin
- **WHEN** un usuario con rol `admin` envía credenciales válidas
- **THEN** el sistema crea una sesión válida y permite acceder a rutas del grupo `(admin)`

#### Scenario: Credenciales inválidas
- **WHEN** el usuario envía credenciales inválidas
- **THEN** el sistema rechaza la autenticación con un error claro y no crea sesión

### Requirement: Sesión persistente por cookies httpOnly
El sistema SHALL gestionar la sesión mediante cookies httpOnly (vía `@supabase/ssr` y middleware de refresco) y SHALL NOT almacenar tokens de acceso en `localStorage`.

#### Scenario: Refresco de sesión en navegación
- **WHEN** una sesión está próxima a expirar y el usuario navega la aplicación
- **THEN** el middleware intenta refrescar la sesión sin exigir re-login inmediato si el refresh es válido

#### Scenario: Sin token en almacenamiento web inseguro
- **WHEN** la aplicación almacena estado de autenticación en el cliente
- **THEN** no se persisten access/refresh tokens en `localStorage` ni `sessionStorage`

### Requirement: Cierre de sesión
El sistema SHALL permitir cerrar sesión mediante el flujo definido por el contrato (`POST /auth/logout` o equivalente) invalidando la sesión del lado del servidor/cliente según aplique.

#### Scenario: Logout explícito
- **WHEN** el usuario solicita cerrar sesión
- **THEN** la sesión queda invalidada y las rutas protegidas redirigen a login

### Requirement: Sesión actual y rol
El sistema SHALL exponer la sesión/usuario actual (incluyendo rol `admin` o `tecnico`) mediante `GET /auth/me` o equivalente para habilitar guardas de UI y API.

#### Scenario: Consulta de sesión autenticada
- **WHEN** un usuario autenticado solicita su perfil/sesión
- **THEN** el sistema retorna el identificador y rol asociados al token/cookie válida

#### Scenario: Sin sesión válida
- **WHEN** una solicitud de sesión actual se realiza sin autenticación válida
- **THEN** el sistema responde con estado no autorizado según el contrato

### Requirement: Control de acceso por rol en rutas
El sistema SHALL restringir el acceso a rutas `(tecnico)` a usuarios con rol `tecnico` y a rutas `(admin)` a usuarios con rol `admin`, con redirecciones apropiadas.

#### Scenario: Técnico intenta acceder a ruta admin
- **WHEN** un usuario con rol `tecnico` navega a una ruta protegida de administración
- **THEN** el sistema deniega el acceso (redirección o error) y no muestra contenido admin

#### Scenario: Admin intenta acceder a ruta técnico
- **WHEN** un usuario con rol `admin` navega a una ruta exclusiva del técnico
- **THEN** el sistema aplica la política definida (permite solo si el producto lo exige; por defecto deniega o redirige según diseño) de forma consistente con `mvp-v1` 

> Nota: En `mvp-v1`, las experiencias son separadas por rol; el acceso cruzado no es un requisito del MVP salvo que el diseño lo permita explícitamente.