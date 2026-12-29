# Tareas por feature (OpenSpec)

Este directorio contiene un archivo de tarea **por cada change** `feat-*` para asignar a integrantes del equipo.

> Estado (2026-12-26): acuerdo actual = backend **Java** + front demo con mocks
> (ADR-0006). El scaffold `web/` ya existe; health, adaptador mock y las 9 pantallas
> siguen como trabajo de desarrollo en los changes. Supabase y offline real están
> diferidos.
>
> **Fase backend en curso (2026-12-26):** implementación del contrato
> `openapi.yaml` 0.2.2 completo en Java (12 endpoints restantes + health),
> migraciones `V2__dominio`/`V3__seed`, Bruno smoke extendido. El DoD de
> `TASK-feat-foundations.md` se divide: ítems de health/backend se marcan en
> esta fase; ítems de mock PWA (`API_MODE=mock`, lint/typecheck/test web) siguen
> en el change `feat-foundations`.

## Mapeo
- `TASK-feat-foundations.md` → `openspec/changes/feat-foundations/` (scaffold hecho; health backend en fase actual; mock PWA pendiente)
- `TASK-feat-auth.md` → `openspec/changes/feat-auth/` (backend: **hecho**, 10/10 tests ✓)
- `TASK-feat-ots-tecnico.md` → `openspec/changes/feat-ots-tecnico/` (backend: en fase actual)
- `TASK-feat-ejecucion-conformidad.md` → `openspec/changes/feat-ejecucion-conformidad/` (backend: en fase actual)
- `TASK-feat-offline-sync.md` → `openspec/changes/feat-offline-sync/` (solo UI en la demo; backend: stubs 501/404)
- `TASK-feat-admin-ots.md` → `openspec/changes/feat-admin-ots/` (backend: en fase actual)

## Cómo usar
1. Asigna un archivo/tarea a una persona (o crea un issue/ticket en tu plataforma y pega el contenido).
2. La persona debe leer primero: `README.md`, `web/README.md`, `docs/adr/0006-backend-java-demo-mock.md`, `contract/openapi.yaml`, `design/wireframes-mvp.md` y luego el change asignado en `openspec/changes/<feat-*>/`.
3. Al finalizar, validar: `openspec validate <feat-*> --strict`.

> Contexto global: `openspec/changes/archive/2026-12-29-mvp-v1/` es referencia (no reemplaza el trabajo del `feat-*` asignado).