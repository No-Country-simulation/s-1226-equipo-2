# Tareas por feature (OpenSpec)

Este directorio contiene un archivo de tarea **por cada change** `feat-*` para asignar a integrantes del equipo.

## Mapeo
- `TASK-feat-auth.md` → `openspec/changes/feat-auth/`
- `TASK-feat-ots-tecnico.md` → `openspec/changes/feat-ots-tecnico/`
- `TASK-feat-ejecucion-conformidad.md` → `openspec/changes/feat-ejecucion-conformidad/`
- `TASK-feat-offline-sync.md` → `openspec/changes/feat-offline-sync/`
- `TASK-feat-admin-ots.md` → `openspec/changes/feat-admin-ots/`

## Cómo usar
1. Asigna un archivo/tarea a una persona (o crea un issue/ticket en tu plataforma y pega el contenido).
2. La persona debe leer primero: `README.md` (sección OpenSpec), `Decisiones-MVP.md`, `contract/openapi.yaml`, y luego el change asignado en `openspec/changes/<feat-*>/`.
3. Al finalizar, validar: `openspec validate <feat-*> --strict`.

> Contexto global: `openspec/changes/mvp-v1/` es referencia (no reemplaza el trabajo del `feat-*` asignado).