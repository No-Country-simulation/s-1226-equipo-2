# Pendientes para arrancar el lunes 14 — alcance v2

> **Uso de este documento:** los PDFs (`FieldFlow-MVP.pdf` y `FieldFlow-Referencia.pdf`) sirven para que el equipo apruebe el alcance. Este archivo lista lo que falta para convertirlo en insumos ejecutables y arrancar el lunes sin ambigüedad.
>
> **Estado:** alcance v2 cerrado por el autor; pendiente de revisión del equipo.
>
> **Regla:** si el equipo aprueba, no se vuelve a discutir el alcance: se producen los artefactos de esta lista y se valida la puerta del domingo.

---

## 1. Lo que ya está listo

| Insumo | Archivo | Qué aporta |
|---|---|---|
| Alcance corto | `FieldFlow-MVP.md` | Must/Won't por rol, demo y DoD |
| Análisis y requerimientos | `FieldFlow-Referencia.md` | RF-01..09, RNF-01..06, estados, flujos, DER |
| Decisiones | `Decisiones-MVP.md` | D1–D26 y riesgos aceptados (D21–D26 cierran §7/§8.2) |
| Contrato de API | `contract/openapi.yaml` | 12 endpoints, schemas, eventos y errores |
| Modelo de datos | `contract/schema.sql` | Tablas, RLS, RPC transaccional, guardas evento→rol, idempotencia y triggers |
| Dataset de demo | `contract/seed.sql` / `seed.json` | Usuarios, catálogo, OTs, checklist y conformidad con firma |
| ADRs | `docs/adr/0001..0005` | Contrato, auth, offline, storage y PWA |
| Diagramas | `diagramas/` | Estados, flujo end-to-end, offline y arquitectura |

Con esto se puede **aprobar** el proyecto. Todavía no se puede **ejecutar** sin las historias, las specs y las tareas.

---

## 2. Lo que falta (checklist)

### P0 — Bloqueantes para el lunes

| ID | Artefacto | Ruta propuesta | Contenido mínimo | Estimación |
|---|---|---|---|---|
| P0-01 | Constitución | `AGENTS.md` | Stack, estructura, boundaries, comandos de verificación | 1 h |
| P0-02 | OpenSpec listo | `openspec/` | OpenSpec 2.4.0 inicializado, scope project | 0,5 h |
| P0-03 | Propuesta | `openspec/changes/archive/2026-12-29-mvp-v1/proposal.md` | Problema, actores, alcance, no-goals, riesgos | 1,5 h |
| P0-04 | Spec auth | `.../specs/auth/spec.md` | US + EARS + escenarios | 0,5 h |
| P0-05 | Spec work-orders | `.../specs/work-orders/spec.md` | US + EARS + escenarios | 0,5 h |
| P0-06 | Spec work-order-detail | `.../specs/work-order-detail/spec.md` | US + EARS + escenarios | 0,5 h |
| P0-07 | Spec execution | `.../specs/execution/spec.md` | US + EARS + escenarios | 0,5 h |
| P0-08 | Spec evidence | `.../specs/evidence/spec.md` | US + EARS + escenarios | 0,5 h |
| P0-09 | Spec conformity | `.../specs/conformity/spec.md` | US + EARS + escenarios | 0,5 h |
| P0-10 | Spec offline | `.../specs/offline/spec.md` | US + EARS + escenarios | 1 h |
| P0-11 | Spec admin-closure | `.../specs/admin-closure/spec.md` | US + EARS + escenarios | 0,5 h |
| P0-12 | Diseño técnico | `openspec/changes/archive/2026-12-29-mvp-v1/design.md` | Rutas, API, auth, IndexedDB/outbox, RLS, tokens UI | 2 h |
| P0-13 | Tareas | `.../tasks.md` | Tareas atómicas con archivos y verificación | 2 h |
| P0-14 | Pantallas | `design/fieldflow.pen` | 10 frames con la paleta del PDF | 3 h |
| P0-15 | Trazabilidad | sección de `design.md` | RF/RNF → US → spec → tarea → test | 1 h |
| P0-16 | Validación | — | `openspec validate mvp-v1 --strict` en verde + commit | 0,5 h |

### P1 — Recomendado antes de codear

| ID | Artefacto | Ruta | Contenido |
|---|---|---|---|
| P1-01 | Matriz de permisos | `design.md` § permisos | Qué puede hacer cada rol por ruta y por transición (evento→rol) |
| P1-02 | Contrato de errores UI | `design.md` § errores | 400/401/403/404/409/413/500 → mensaje y acción |
| P1-03 | Plan de pruebas | `tasks.md` § tests | Unit de estados/outbox, contrato mock y E2E |
| P1-04 | Guion de demo | `FieldFlow-MVP.md` § 8 | Ya existe; revisar contra las pantallas |
| P1-05 | Checklist de demo | `demo-checklist.md` | Pasos, usuarios, datos y modo avión |
| P1-06 | Idempotencia en el adaptador mock | `design.md` § offline | Replicar `public.idempotencia` en el mock para que un reintento no duplique efectos |

---

## 3. Contenido mínimo de cada artefacto

### P0-01 — `AGENTS.md`

Debe responder:

1. **Stack:** Next.js 16 + React + TypeScript + Tailwind, Supabase, OpenSpec, Pen.dev.
2. **Estructura:** `web/`, `contract/`, `design/`, `openspec/`, `docs/`.
3. **Comandos:** `pnpm dev`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `openspec validate mvp-v1 --strict`.
4. **Boundaries:**
   - **Always:** actualizar contrato antes que código; tests y tipos en verde.
   - **Ask first:** cambiar esquema, RLS, RPC o dependencias nuevas.
   - **Never:** commitear `.env`, tocar RLS de producción, romper append-only.

### P0-03 — `proposal.md`

Secciones:

- Problema y contexto (No Country, 4 semanas, 1 dev).
- Actores: admin, técnico, cliente en sitio.
- Alcance Must por rol (copiado de `Decisiones-MVP.md` §2).
- No-goals (Won't).
- Capacidades y sus specs.
- Riesgos aceptados (iOS offline, un dev, 4 semanas).
- Criterio de éxito: demo end-to-end.

### P0-04..P0-11 — Specs EARS

Cada `spec.md` lleva:

1. **Propósito de la capacidad.**
2. **Historias de usuario** con ID (`US-AUTH-01`, `US-EXEC-02`…).
3. **Requisitos EARS:** `CUANDO … el sistema SHALL …`.
4. **Escenarios** `GIVEN / WHEN / THEN`.
5. **Errores y estados vacíos.**
6. **Fuera de alcance de la capacidad.**

Ejemplo de historia:

> **US-AUTH-01 — Entrar según rol**
> Como usuario quiero iniciar sesión para acceder solo a lo que me corresponde.
>
> - Dado un admin válido, cuando entra, entonces llega a `/admin/ots`.
> - Dado un técnico válido, cuando entra, entonces llega a `/tecnico/ots`.
> - Dado un usuario sin sesión, cuando abre una ruta privada, entonces vuelve a `/login`.

Ejemplo de requisito:

> CUANDO el usuario envía credenciales válidas, el sistema SHALL crear la sesión en cookie httpOnly y SHALL redirigir según `perfil.rol`.

### P0-12 — `design.md`

Debe cubrir:

- Mapa de rutas por rol: `(auth)`, `(tecnico)`, `(admin)`.
- Capa `/api/v1`: Route Handlers, adaptadores `mock`/`supabase`, variables de entorno.
- Auth: `@supabase/ssr`, middleware, guardas, logout y limpieza de IndexedDB.
- Persistencia offline: service worker (Serwist), IndexedDB (`idb`), outbox y estados.
- Evidencia: compresión en canvas, Storage, URLs firmadas, firma PNG.
- RLS y RPC: qué hace el backend y qué no duplica la UI.
- Tokens de UI: `#0f4c57`, `#146b78`, `#1c2b33`, `#f4f7f8`, tipografía y espaciado.
- Enlaces a los frames de `design/fieldflow.pen`.
- Matriz de permisos y tabla de errores.

### P0-13 — `tasks.md`

Formato por tarea:

```markdown
- [ ] T-012 — Middleware de sesión y guardas por rol
  - Archivos: `web/middleware.ts`, `web/lib/supabase/server.ts`
  - Depende de: T-010
  - Aceptación: admin → /admin/ots; técnico → /tecnico/ots; sin sesión → /login
  - Verificación: `pnpm typecheck` + prueba manual de los tres casos
```

Orden por etapas: fundación → auth → Mis OTs → detalle/transiciones → ejecución → evidencia → conformidad → offline → admin/cierre → Supabase real/demo.

### P0-14 — `design/fieldflow.pen`

Frames mínimos:

**Técnico (7):** login · Mis OTs · detalle · ejecución · evidencia · conformidad · estado de sync.

**Admin (3):** login · OTs (lista/alta/asignación) · detalle/cierre.

Cada frame debe incluir estados: vacío, cargando, error, offline y éxito. Usar la paleta del PDF y enlazar cada frame desde `design.md`.

### P0-15 — Trazabilidad

| RF/RNF | Historia | Spec | Tarea | Test |
|---|---|---|---|---|
| RF-05 | US-WO-01 | `work-orders` | T-020 | contrato + E2E |
| RF-06 | US-EXEC-01 | `execution` | T-040 | unit + E2E |
| RF-07 | US-CONF-01 | `conformity` | T-060 | E2E |
| RNF-04 | US-OFF-01 | `offline` | T-070 | E2E modo avión |

---

## 4. Orden de producción y puerta de cierre

| Bloque | Horas | Salida |
|---|---|---|
| Constitución + OpenSpec | 1,5 | `AGENTS.md`, `openspec/` |
| Propuesta + 8 specs | 6 | `proposal.md`, `specs/*/spec.md` |
| Diseño + trazabilidad | 3 | `design.md` |
| Tareas | 2 | `tasks.md` |
| Pantallas | 3 | `design/fieldflow.pen` |
| Validación y commit | 1 | `openspec validate --strict` en verde |

**Puerta del domingo 13:**

- [ ] `openspec validate mvp-v1 --strict` sin errores.
- [ ] Cada Must tiene al menos una historia y un escenario.
- [ ] `design.md` cubre rutas, API, auth, offline, RLS y enlaces a frames.
- [ ] Cada tarea tiene archivos, aceptación y verificación.
- [ ] Cero menciones a Flutter en decisiones, alcance y specs.
- [ ] Commit con todos los artefactos.

Si la puerta no pasa, el lunes se arranca igual por `foundation`, pero el alcance no se considera cerrado.

---

## 5. Primer día (lunes 14)

1. `pnpm create next-app web --ts --tailwind --app --eslint`.
2. Proyecto Supabase + `schema.sql` + `seed.sql`.
3. `@supabase/ssr`: browser client, server client y `middleware.ts`.
4. Login/logout + guardas por rol y layouts base.
5. `/api/v1/health` + esqueleto del adaptador mock con `contract/seed.json`.
6. Prueba mínima: login admin → panel; login técnico → Mis OTs.
7. Commit del vertical slice (scaffold + auth + mock).

---

## 6. Decisiones que faltan confirmar

| # | Pregunta | Recomendación |
|---|---|---|
| 1 | ¿Historias en español con IDs en inglés? | Sí: texto en español, IDs `US-AUTH-01` |
| 2 | ¿Un cambio `mvp-v1` o varios? | Uno solo con 8 specs; se archiva al final |
| 3 | ¿Quién dibuja los frames? | Generarlos en `design/fieldflow.pen` con la paleta del PDF y revisarlos entre todos |

---

## 7. Fuera de alcance (no producir)

CRUD de catálogos, recurrencias, agenda editable, dashboards, reportes, push, roles granulares, sync delta con conflictos, editor de plantillas y firma digital certificada.
