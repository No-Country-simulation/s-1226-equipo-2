# Tareas por feature (OpenSpec)

Este directorio contiene un archivo de tarea **por cada change** `feat-*` para asignar a integrantes del equipo.

> Estado (2026-12-19): acuerdo actual = backend **Java** + front demo con mocks
> (ADR-0006). El scaffold `web/` ya existe; health, adaptador mock y las 9 pantallas
> siguen como trabajo de desarrollo en los changes. Supabase y offline real están
> diferidos.

## Mapeo
- `TASK-feat-foundations.md` → `openspec/changes/feat-foundations/` (scaffold hecho; faltan health y mock)
- `TASK-feat-auth.md` → `openspec/changes/feat-auth/`
- `TASK-feat-ots-tecnico.md` → `openspec/changes/feat-ots-tecnico/`
- `TASK-feat-ejecucion-conformidad.md` → `openspec/changes/feat-ejecucion-conformidad/`
- `TASK-feat-offline-sync.md` → `openspec/changes/feat-offline-sync/` (solo UI en la demo)
- `TASK-feat-admin-ots.md` → `openspec/changes/feat-admin-ots/`
- `TASK-feat-datos.md` → `openspec/changes/feat-datos/` (el change se crea en la tarea DATOS-01)

## Cómo usar
1. Asigna un archivo/tarea a una persona (o crea un issue/ticket en tu plataforma y pega el contenido).
2. La persona debe leer primero: `README.md`, `web/README.md`, `docs/adr/0006-backend-java-demo-mock.md`, `contract/openapi.yaml`, `design/wireframes-mvp.md` y luego el change asignado en `openspec/changes/<feat-*>/`.
3. Al finalizar, validar: `openspec validate <feat-*> --strict`.

> Contexto global: `openspec/changes/mvp-v1/` es referencia (no reemplaza el trabajo del `feat-*` asignado).