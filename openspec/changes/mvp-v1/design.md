# Design: mvp-v1 (FieldFlow PWA)

## Context
- Proyecto: FieldFlow (No Country, simulación). MVP de 4 semanas, 1 desarrollador.
- Producto: **una sola PWA Next.js (App Router)** con dos experiencias por rol:
  - **Técnico (mobile-first):** ejecución en campo, offline-first, evidencia y conformidad.
  - **Admin (desktop-first):** alta/asignación y cierre de OTs, revisión de evidencia/historial.
- Backend: **Supabase** (Auth, Postgres, Storage). Contrato-first: la UI y handlers consumen `contract/openapi.yaml`.
- Fuentes de verdad: `Decisiones-MVP.md` (D1–D26), `FieldFlow-MVP.md`, `contract/openapi.yaml`, `contract/schema.sql`, ADRs `docs/adr/0001..0005`.

## Goals / Non-Goals
**Goals**
- Entregar demo end-to-end: admin crea/asigna OT → técnico ejecuta en campo (offline posible) → sincroniza → admin revisa y finaliza/cierra.
- Mantener consistencia de dominio: estados OT canónicos, transiciones por comando con `estado_esperado`, historial append-only, efectos en RPC transaccional.
- Offline práctico (MVP): lectura cacheada + autosave + outbox con `Idempotency-Key` y estados visibles.
- Seguridad mínima viable: sesión por cookies httpOnly (`@supabase/ssr`), guardas por rol en middleware/layouts, RLS en Supabase.

**Non-Goals**
- CRUD de catálogos, editor de plantillas, recurrencias, dashboards/reportes, push notifications.
- Sync delta avanzado, resolución de conflictos compleja, firma digital certificada.
- Multi-tenant real, hardening de producción completo.

## Decisions (key)
- **Frontend único:** Next.js 16 + TypeScript + Tailwind, App Router. Route groups sugeridos: `(auth)`, `(tecnico)`, `(admin)`.
- **Capa API:** Route Handlers en `/api/v1` que implementan el OpenAPI. Adaptador `mock` (lee `contract/seed.json`) y `supabase` (toggle por `API_MODE`), sin que la UI cambie.
- **Auth:** Supabase Auth email/password; sesión en cookies httpOnly vía `@supabase/ssr`; refresh en `middleware.ts`. Roles `admin | tecnico`.
- **Datos de servidor (UI):** TanStack Query o SWR (a confirmar en scaffold) para cache/revalidación; formularios con React Hook Form + Zod alineado al contrato.
- **Offline (técnico):** Service Worker (Serwist recomendado) para app shell/assets; IndexedDB (`idb`) para OTs cacheadas, borradores y blobs; **outbox** para comandos/fotos/firma con reintentos y `Idempotency-Key`.
- **Storage:** bucket privado `evidencias` (Supabase Storage). Fotos: compresión client-side (canvas, JPEG ≤ ~1280 px/lado). Firma: PNG generado desde canvas; se sube como archivo/flujo definido por contrato/implementación (nunca base64 persistido en BD).
- **Tiempos:** backend persiste UTC; UI muestra hora local (por defecto `America/Bogota`).
- **Dueño de ejecución:** un solo técnico dueño (`es_dueno`) para eventos de campo; admin maneja gestión.

## Architecture (high level)
```text
Browser (PWA)
  ├─ (auth) Login
  ├─ (tecnico) Mis OTs / Detalle / Ejecución / Conformidad / Sync
  └─ (admin) OTs (crear+asignar) / Detalle (evidencia+historial+cierre)
        │
        ▼
Next.js App Router
  ├─ Server Components (lectura/layout)
  ├─ Client Components (formularios, firma, cámara, outbox UI)
  └─ Route Handlers /api/v1  ──► Adaptador mock | supabase
                                  ├─ mock: contract/seed.json
                                  └─ supabase: Auth/DB/Storage + RPC transicionar_ot
```

## Screens (MVP)
### Técnico (mobile-first, Must)
1. **Login** (`/login` o ruta equivalente)
   - Email/password, errores claros, redirección por rol.
2. **Mis OTs** (lista)
   - Filtros: fecha/rango (`desde`, `hasta`) y estado; prioridad visible; indicador de sync por ítem/lote.
3. **Detalle de OT**
   - Cliente, sede (dirección + referencia de acceso), equipo, tipo, prioridad, ventana, descripción, asignados, último estado.
   - Historial del equipo (solo lectura).
4. **Ejecución**
   - Checklist (items desde snapshot/plantilla aplicada a la ejecución), notas, mediciones, observaciones, fotos (cámara/galería con compresión).
5. **Conformidad**
   - Resumen del trabajo, firmante (nombre/cargo), comentario, firma en canvas, resultado.
6. **Sincronización** (puede ser sección/panel en Mis OTs o pantalla dedicada)
   - Pendientes, errores, reintento manual; estados `guardado_local | pendiente | sincronizando | sincronizado | error`.

### Admin (desktop-first, Must)
1. **Login**
2. **OTs (gestión mínima)**
   - Listado básico (lo necesario para demo) + acción **crear OT** + **asignar técnico** (solapamiento básico). (Catálogos por seed.)
3. **Detalle de OT**
   - Evidencia (fotos, checklist respondido, notas), firma/conformidad, historial de estados, acciones: `finalizar`, `cierre_sin_firma` (motivo), `rechazo_conformidad` (si aplica), `reprogramar` (motivo), `cancelar` (motivo), y movimientos de agenda/asignación según contrato/RPC.

## Core flows (sequence highlights)
### Flujo técnico principal (happy path)
1. Técnico inicia sesión → ve **Mis OTs** (desde API o cache).
2. Abre Detalle → `iniciar_viaje` (`asignada` → `en_camino`) con `estado_esperado`.
3. `iniciar_trabajo` (`en_camino` → `en_ejecucion`) → crea/usa ejecución y snapshot de checklist (según contrato/RPC).
4. En Ejecución: autosave de borradores en IndexedDB; comandos/evidencias en outbox si offline.
5. `completar_trabajo` (`en_ejecucion` → `pendiente_conformidad`) requiere: checklist 100% (N/A justificado) + ≥1 nota/observación.
6. Registra conformidad (`POST .../conformidad`) — **no cambia estado**.
7. Al volver red, outbox sincroniza; admin finaliza desde Detalle admin.

### Offline (MVP)
- **Lectura:** OTs asignadas y contexto relevantes cacheados en IndexedDB (cuando el usuario las abrió o por estrategia definida); SW cachea app shell.
- **Escritura:** cualquier comando/transición/evidencia/firma se encola en outbox con `Idempotency-Key`. Si offline, queda `pendiente` y se reintenta con backoff; UI muestra error y permite reintento manual.
- **Conflictos:** backend responde `409` si `estado_esperado` no coincide → cliente reconcilia (refrescar detalle) y no sobrescribe silenciosamente.
- **Cierre seguro:** advertir si hay pendientes antes de salir/cerrar flujo crítico (definir UX exacta en implementación).

## API contract mapping (must align)
- Implementar y respetar `contract/openapi.yaml` (endpoints de auth, `/me/ots`, `/ots`, `/ots/{id}`, transiciones, ejecuciones, evidencias, conformidad, historial equipo, etc., según esté definido allí).
- Regla: **no** cambiar contrato sin actualizar `openapi.yaml`, adaptador mock y tests/consumidores.

## Security & permissions (minimum)
- Cookies `httpOnly`, `SameSite=Lax` (ajustar según necesidades), sin tokens en `localStorage`.
- Middleware + layouts: restringir rutas `(tecnico)` y `(admin)` por rol.
- Backend: RLS y validaciones en RPC; la API nunca expone operaciones fuera de permisos.
- Fotos/firma en bucket privado con URLs firmadas (según diseño de storage en ADR/contract).

## Risks / Trade-offs
- iOS PWA: limitaciones de Background Sync y posible purga de almacenamiento → demo enfocada en Android Chrome instalada.
- Compresión de imágenes y tiempo de subida en campo → UX de progreso/estados clara.
- Alcance admin reducido puede limitar demos si faltan datos; mitigar con `seed.sql` sólido.

## Open questions (to resolve during implementation)
- Elección final de librería de data fetching (TanStack Query vs SWR) y estructura exacta de carpetas en `web/`.
- Estrategia concreta de precache de detalle de OTs (qué campos mínimamente necesarios para ejecución offline).
- UX exacta del “estado de sincronización” (pantalla dedicada vs panel) y mensajes de conflicto 409.