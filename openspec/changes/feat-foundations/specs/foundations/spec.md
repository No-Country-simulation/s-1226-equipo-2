# Capability: foundations

## ADDED Requirements

### Requirement: Supabase demo reproducible
El proyecto SHALL proveer un entorno Supabase demo reproducible aplicando `contract/schema.sql` y `contract/seed.sql`, con usuarios Auth de roles `admin` y `tecnico`, y un bucket privado `evidencias` configurado para el flujo del MVP.

#### Scenario: Entorno demo inicializado
- **WHEN** un desarrollador sigue la documentación del repositorio para inicializar Supabase demo
- **THEN** el esquema y el seed quedan aplicados y existen usuarios demo con roles válidos para pruebas

### Requirement: Scaffold web base
El repositorio SHALL incluir una aplicación `web/` (Next.js 16 App Router, TypeScript estricto, Tailwind) con estructura base de route groups `(auth)`, `(tecnico)`, `(admin)` y scripts de calidad definidos.

#### Scenario: Levantar aplicación web
- **WHEN** un desarrollador instala dependencias y ejecuta el comando de desarrollo en `web/`
- **THEN** la aplicación arranca sin errores de configuración base y expone las rutas base del proyecto

### Requirement: API health mínima
El sistema SHALL exponer un endpoint de salud en `/api/v1/health` (o la ruta equivalente documentada) que indique disponibilidad del servicio API.

#### Scenario: Consulta de health
- **WHEN** se realiza una solicitud al endpoint de salud
- **THEN** la respuesta indica estado OK según la convención del proyecto

### Requirement: Adaptador mock-first para API
El sistema SHALL soportar un modo `mock` activado por configuración (`API_MODE=mock`) que sirva datos desde `contract/seed.json` (o fuente versionada equivalente) para permitir desarrollo sin depender de Supabase en la fase inicial. La integración con Supabase real SHALL integrarse posteriormente manteniendo compatibilidad con `contract/openapi.yaml`.

#### Scenario: Desarrollo con mock
- **WHEN** `API_MODE=mock` está activo
- **THEN** los endpoints implementados en modo mock devuelven datos coherentes con el seed del contrato

#### Scenario: Modo supabase no implementado aún
- **WHEN** `API_MODE=supabase` está activo y la integración aún no está implementada
- **THEN** el sistema responde con un error claro y documentado (o no expone rutas no implementadas) sin romper el contrato acordado