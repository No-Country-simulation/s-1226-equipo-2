# Design: mvp-v1 (FieldFlow PWA)

## Context
- Proyecto: FieldFlow (No Country, simulación). MVP de 4 semanas, trabajo dividido:
  backend en Java (otro integrante) y frontend en PWA Next.js con pantallas mockeadas.
- Producto: **una sola PWA Next.js (App Router)** con dos experiencias por rol:
  - **Técnico (mobile-first):** ejecución en campo, evidencia y conformidad.
  - **Admin (desktop-first):** alta/asignación y cierre de OTs, revisión de evidencia/historial.
- Backend: **Java** (en construcción). Contrato-first: la UI y los handlers consumen
  `contract/openapi.yaml`. Mientras tanto, `API_MODE=mock` sirve datos desde
  `contract/seed.json`.
- Fuentes de verdad: `Decisiones-MVP.md` (D1–D26), `FieldFlow-MVP.md`, `contract/openapi.yaml`,
  `contract/seed.json`, ADRs `docs/adr/0001`, `0005`, `0006`. Los ADR-0002/0003/0004
  describen la fase posterior (ver ADR-0006).

## Goals / Non-Goals
**Goals**
- Entregar demo end-to-end: admin crea/asigna OT → técnico ejecuta en campo → registra
  evidencia y conformidad → admin revisa y finaliza/cierra.
- Mantener consistencia de dominio: estados OT canónicos, transiciones por comando con
  `estado_esperado`, historial append-only, efectos transaccionales en el backend.
- Demo interactiva con mocks: los comandos cambian estado en memoria y reproducen
  las reglas críticas (`409`, motivos, dueño, puertas de evidencia, idempotencia).
- Seguridad mínima viable para la demo: cookies httpOnly y guardas por rol en layouts.

**Non-Goals**
- CRUD de catálogos, editor de plantillas, recurrencias, dashboards/reportes, push notifications.
- Offline real (Service Worker, IndexedDB, outbox), sync delta y firma digital certificada.
- Supabase en la entrega actual (`schema.sql`/`seed.sql` son solo referencia de reglas).
- Multi-tenant real y hardening de producción.

## Decisions (key)
- **Frontend único:** Next.js 16 + TypeScript + Tailwind, App Router. Route groups:
  `(auth)`, `(tecnico)`, `(admin)`.
- **Capa API:** Route Handlers en `/api/v1` que implementan el OpenAPI. Adaptadores
  `mock` (lee `contract/seed.json`) y `remote` (backend Java vía `API_BASE_URL`),
  sin que la UI cambie.
- **Auth:** email/password contra el seed en modo `mock`; sesión en cookie httpOnly
  firmada por la PWA. En modo `remote`, la sesión la emite el backend Java.
  Roles `admin | tecnico`. Sin `@supabase/ssr` en la entrega demo.
- **Datos de servidor (UI):** `fetch` tipado contra `/api/v1` (cliente en `web/`);
  decisiones de librería de formularios/data fetching se toman en los `feat-*`.
- **Offline (técnico):** en la demo solo indicadores visuales de sincronización y
  panel T6 con datos simulados. El diseño completo (SW + IndexedDB + outbox) queda
  diferido según ADR-0003.
- **Storage:** en la demo las fotos se previsualizan en el navegador y la firma es
  un PNG generado en canvas; no hay bucket ni URLs firmadas (ADR-0004 diferido).
- **Tiempos:** backend persiste UTC; UI muestra hora local (por defecto `America/Bogota`).
- **Dueño de ejecución:** un solo técnico dueño (`es_dueno`) para eventos de campo;
  admin maneja gestión.

## Architecture (high level)
```text
Browser (PWA)
  ├─ (auth) Login técnico / Login admin
  ├─ (tecnico) Mis OTs / Detalle / Ejecución / Conformidad / Sync
  └─ (admin) OTs (crear+asignar) / Detalle (evidencia+historial+cierre)
        │
        ▼
Next.js App Router
  ├─ Server Components (lectura/layout)
  ├─ Client Components (formularios, firma, fotos, panel sync)
  └─ Route Handlers /api/v1 ──► API_MODE=mock  → contract/seed.json + estado en memoria
                              └─ API_MODE=remote → backend Java (API_BASE_URL)
```

## Screens (MVP, 9 Must)
### Técnico (mobile-first)
1. **Login** (`(auth)/login`) — email/password, error inline, redirect por rol.
2. **Mis OTs** — filtros `desde/hasta/estado`, prioridad, estado y sync por ítem.
3. **Detalle de OT** — cliente, sede (dirección + referencia), equipo, tipo, prioridad,
   ventana, descripción, asignados, estado e historial del equipo (lectura).
4. **Ejecución** — checklist (snapshot), notas/mediciones/observaciones, fotos con estados.
5. **Conformidad** — resumen, firmante (nombre/cargo), comentario, resultado, firma canvas.
6. **Sincronización** — pendientes, errores, reintento manual y advertencia de salida.

### Admin (desktop-first)
1. **Login** (`(auth)/admin/login`).
2. **OTs (gestión mínima)** — listado (`GET /ots`), crear, asignar técnico con solapamiento.
3. **Detalle admin** — evidencia, conformidad/firma, historial; acciones `finalizar`,
   `cierre_sin_firma` (+motivo), `rechazo_conformidad`, `reprogramar` (+motivo),
   `cancelar` (+motivo) y movimientos de agenda/asignación según contrato.

## Core flows (sequence highlights)
### Flujo técnico principal (happy path)
1. Técnico inicia sesión → ve **Mis OTs** (desde mock o cache de la API).
2. Abre Detalle → `iniciar_viaje` (`asignada` → `en_camino`) con `estado_esperado`.
3. `iniciar_trabajo` (`en_camino` → `en_ejecucion`) crea la ejecución con snapshot de checklist.
4. En Ejecución: edita checklist, notas, mediciones y fotos; la UI marca "guardado local".
5. `completar_trabajo` (`en_ejecucion` → `pendiente_conformidad`) exige checklist 100%
   (N/A justificado) y ≥1 nota/observación.
6. Registra conformidad (`POST .../conformidad`) — **no cambia estado**.
7. Admin finaliza/cierra desde Detalle admin.

### Conflicto y sincronización (demo)
- El mock responde `409` cuando `estado_esperado` no coincide (se puede provocar con
  `?simular409=1` en la demo) → banner con `Refrescar`, sin sobrescribir cambios locales.
- El panel T6 muestra pendientes/errores simulados y reintento manual; sin SW ni outbox reales.

## API contract mapping (must align)
- Implementar y respetar `contract/openapi.yaml` (auth, `/me/ots`, `/ots` GET/POST,
  `/ots/{id}`, transiciones, equipos/historial, ejecuciones, evidencias, conformidad,
  sync).
- Regla: **no** cambiar contrato sin actualizar `openapi.yaml`, el adaptador mock y
  los consumidores. `GET /ots` y `POST /sync/cambios/{id}/reintentar` se añadieron en 0.2.1.

## Security & permissions (minimum)
- Cookies `httpOnly`, `SameSite=Lax` (ajustar `secure` según entorno), sin tokens en `localStorage`.
- Guardas en layouts `(tecnico)` y `(admin)` por rol.
- Backend Java: validación de permisos y reglas de negocio; la UI solo oculta acciones no permitidas.

## Risks / Trade-offs
- Sin backend real, la paridad de reglas depende de que Java respete el OpenAPI →
  validar con tests de contrato al integrar `API_MODE=remote`.
- El estado del mock es en memoria: se pierde al reiniciar el servidor (aceptable en demo).
- Datos del `.pen` distintos del seed → prevalecen los del seed; el `.pen` es referencia visual.

## Open questions (a resolver en los `feat-*`)
- Librería de formularios/data fetching y estructura exacta de carpetas en `web/`.
- UX exacta de los mensajes de conflicto `409` y del panel de sincronización.
- Alcance real de fotos (captura con cámara vs selección de archivo local) en la demo.
