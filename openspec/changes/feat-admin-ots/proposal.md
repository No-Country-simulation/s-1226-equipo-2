# Change: feat-admin-ots

## Why
El admin debe crear y asignar OTs, y cerrar/revisar el ciclo (evidencia, conformidad, acciones de gestión) para habilitar el trabajo del técnico y completar la demo end-to-end.

## What Changes
- Rutas/layout admin protegidos (solo rol `admin`).
- Pantalla/flujo “OTs”: listado mínimo + crear OT.
- Asignación de técnico con validación de solapamiento (feedback en UI).
- Detalle admin: evidencia, conformidad/firma, historial; acciones de gestión según contrato/RPC (`finalizar`, `cierre_sin_firma`, `rechazo_conformidad`, `reprogramar`, `cancelar`, movimientos de agenda/asignación según aplique).

## Impact
- Affected specs: `admin-ots`
- Affected code (previsto): `web/app/(admin)/*`, componentes de listado/formularios, cliente API `/api/v1`, manejo de motivos y confirmaciones.
- Dependencias: `feat-auth`, `contract/openapi.yaml`, `contract/schema.sql`/RPC para efectos transaccionales.

## Out of Scope
- CRUD completo de catálogos (clientes/sedes/equipos/tipos) — se usa seed en MVP.
- Dashboards, reportes, recurrencias.

## Acceptance (resumen)
- Admin puede crear OT y asignar técnico con validación de solapamiento.
- Admin puede revisar evidencia y ejecutar acciones de gestión permitidas con motivos cuando corresponda.
- Admin no ejecuta eventos de campo del técnico.