> Documento de kickoff para el MVP (4 semanas). Va al grano: qué hay que construir, qué no, y las decisiones ya cerradas antes de codear.
>
> ⚠ **ADR-0006 (2026-12-19): backend actual = Java (Spring Boot), no Supabase.** Las referencias a Supabase (Auth, Postgres+RLS, Storage, RPC, `@supabase/ssr`) de este documento y de `Decisiones-MVP.md` describen la **fase diferida**. Ver `docs/adr/0006-backend-java-demo-mock.md`. Contrato vigente: `contract/openapi.yaml` 0.2.2.
>
> **Estado: alcance v2 congelado (2026-12-12).** Una sola **PWA Next.js** para técnico y admin; el backend sigue siendo Supabase. Se retira Flutter de la entrega. Registro completo en `Decisiones-MVP.md`; contrato y esquema en `contract/`.
>
> **Cubre una sola aplicación:** la PWA que ejecuta el técnico en campo y la vista de administración en desktop, con rutas y layouts por rol.
>
> **Detalle completo** (matriz de transiciones, DER, contrato API, riesgos, plan semanal): ver `FieldFlow-Referencia.md` / `FieldFlow-Referencia.pdf`.
>
> **Fuentes:** `FieldFlow.pdf`, `Requerimientos.pdf`, `Diagrama DER.pdf` (No Country).
>
> **Decisiones cerradas y alcance MVP final:** ver `Decisiones-MVP.md`. Contrato, esquema y seed: `contract/`.

## 1. El problema (en 30 segundos)

Hoy la operación de servicios técnicos vive en planillas, WhatsApp, llamadas y registros sueltos. El problema no es solo coordinar técnicos: es **conectar la planificación con lo que realmente pasa en campo y dejar evidencia**.

Cadena que el sistema debe sostener:

`Cliente → Sede → Equipo → Orden de Trabajo → Asignación → Agenda → Intervención → Evidencia → Conformidad → Historial`

**Criterio de éxito del brief:** una persona toma una OT y, sin buscar en otros sistemas, conoce cliente, ubicación y equipo, técnico asignado, estado y el registro completo (checklist, fotos, notas, conformidad e historial).

## 2. Quién hace qué

| Actor | Plataforma | Responsabilidad |
|---|---|---|
| Administración | **PWA Next.js** (desktop) | Catálogos por seed, crear OT, asignar/reprogramar/cancelar, seguimiento y cierre |
| Técnico | **PWA Next.js** (móvil, instalada) | Ver sus OTs, ejecutar en campo, registrar evidencia y firma |
| Cliente en sitio | Sin app | Recibe el servicio y firma |

**Regla:** es **una sola aplicación** con dos experiencias por rol. La experiencia técnico está optimizada para campo (mobile-first, offline); la experiencia admin es backoffice (desktop-first). No se construyen dos frontends.

## 3. Alcance MVP técnico (experiencia móvil de la PWA)

### Must (lo que sí entra)

| # | Feature | RF |
|---|---|---|
| 1 | Login con rol técnico + sesión persistente (cookie httpOnly) | RNF-05 |
| 2 | **Mis OTs** (hoy/semana, filtro por estado) | RF-05 |
| 3 | **Detalle de OT**: cliente, sede (dirección + referencia), equipo, tipo, prioridad, ventana, descripción, técnicos asignados | RF-08 |
| 4 | **Historial del equipo** (solo lectura) | RF-08 |
| 5 | **Transiciones del técnico**: `En camino → En ejecución → Pendiente de conformidad` | RF-05 |
| 6 | **Ejecución**: checklist, mediciones, notas, observaciones, fotos (cámara del navegador + compresión) | RF-06 |
| 7 | **Conformidad**: firma en canvas + nombre/cargo + comentario del cliente | RF-07 |
| 8 | **Offline PWA**: service worker, cache de OTs en IndexedDB, autosave de borradores y outbox con estado visible (`guardado local / enviando / sincronizado / error`) | RNF-04 |

### Won't (lo que NO entra en la experiencia técnico)

- CRUD de clientes/sedes/equipos/tipos de servicio (RF-01, RF-02) — **admin**.
- Crear OT, asignar/reasignar, reprogramar, cancelar (RF-03, RF-04) — **admin**.
- Mantenimiento preventivo/recurrencias (RF-09) — **admin/backend**.
- Agenda editable, dashboards, reportes, notificaciones push.
- Modo admin dentro del layout técnico (el rol admin tiene su propio layout).
- Sync avanzado con resolución de conflictos compleja (solo el flujo de ejecución offline).

> Si una tarea no ayuda a que el técnico complete una OT con evidencia y firma, queda fuera del MVP.

## 4. MVP Admin (experiencia desktop de la PWA)

La experiencia admin **crea y cierra** el trabajo; sin este mínimo, el técnico no tiene qué ejecutar. Es la misma app Next.js, con layout desktop-first y guardas de rol. Stack: RNF-02 (Next.js).

### Must (mínimo para habilitar el flujo)

> **Recorte por un solo dev:** la experiencia admin baja de 8 a 3 features. El catálogo
> (clientes, sedes, equipos, tipos y plantillas) **se siembra** con
> `contract/seed.sql`; no se construye CRUD en el MVP. Se documenta como recorte
> consciente.

| # | Feature | RF |
|---|---|---|
| 1 | Login + rol admin | RNF-05 |
| 2 | Crear OT (cliente, sede, equipo, tipo, prioridad, ventana, duración) | RF-03 |
| 3 | Asignar técnico con validación simple de solapamiento | RF-04 |
| 4 | Detalle de OT: evidencia, firma, historial y acciones de finalizar/cancelar/reprogramar | RF-05, RF-08 |

> El tablero con filtros avanzados, la búsqueda y el CRUD de catálogos quedan en
> *Should*/*Won't* de la entrega. Para la demo, el detalle y el alta alcanzan.

### Should

- Búsqueda de OTs y clientes.
- Reasignación y reprogramación **con motivo**.
- Tablero de OTs con filtros por estado, fecha y técnico (si el tiempo alcanza).

### Won't (post-MVP)

Dashboards/KPIs, reportes y exportaciones, facturación, recurrencias (RF-09), roles granulares, auditoría avanzada, notificaciones push, adjuntos que no sean fotos e importación masiva.

### Pantallas (3)

Login · OTs (alta + asignación) · Detalle de OT (evidencia + historial + cierre).

### Dependencias admin → técnico

| Admin MVP | Habilita en técnico | Sin esto… |
|---|---|---|
| Auth + roles | Login | No hay sesión ni permisos |
| Crear OT + asignar | “Mis OTs” | El técnico no tiene trabajo que ver |
| Detalle + historial | Historial del equipo | Se pierde la trazabilidad |
| Finalizar / cancelar | Cierre del ciclo | La demo end-to-end no se puede mostrar |

> La **plantilla de checklist** ya no depende del admin: llega por seed (D10) y la PWA la consume del detalle de la OT.

> **Regla con un solo dev:** el orden es contrato → PWA técnico contra mock → admin mínimo. El mock y el seed cubren la ausencia temporal del admin; la ruta crítica sigue siendo el contrato y el alta de OT.

## 5. Máquina de estados (acordada)

La propuesta inicial del equipo era correcta en el flujo principal; la versión revisada agrega cancelación, retrabajo y guardas. **Para la experiencia técnico del MVP solo importan los 3 estados marcados [TÉCNICO] y las transiciones entre ellos.**

```mermaid
stateDiagram-v2
    direction TB

    [*] --> Pendiente : crear OT
    Pendiente --> Asignada : asignar técnico(s) + agenda
    Pendiente --> Cancelada : cancelar
    Asignada --> Pendiente : quitar último técnico
    Asignada --> Asignada : reasignar / mover agenda
    Asignada --> EnCamino : técnico inicia viaje
    Asignada --> Reprogramada : imprevisto (nueva fecha)
    Asignada --> Cancelada : cancelar
    EnCamino --> EnEjecucion : llegada + inicio de trabajo
    EnCamino --> Reprogramada : no se pudo acceder
    EnCamino --> Cancelada : cancelar
    EnEjecucion --> Reprogramada : pausa/corte (evidencia se conserva)
    EnEjecucion --> PendienteConformidad : trabajo completo + evidencia mínima
    EnEjecucion --> Cancelada : cancelar
    PendienteConformidad --> Finalizada : finalizar (admin)
    PendienteConformidad --> EnEjecucion : rechazo / retrabajo (admin)
    PendienteConformidad --> Finalizada : cierre admin sin firma (motivo)
    PendienteConformidad --> Cancelada : cancelar (admin, motivo)
    Reprogramada --> Asignada : nueva agenda confirmada
    Reprogramada --> Cancelada : desiste

    Finalizada --> [*]
    Cancelada --> [*]

    state "Pendiente" as Pendiente
    state "Asignada" as Asignada
    state "Reprogramada" as Reprogramada
    state "En camino [TÉCNICO]" as EnCamino
    state "En ejecución [TÉCNICO]" as EnEjecucion
    state "Pendiente de conformidad [TÉCNICO]" as PendienteConformidad
    state "Finalizada" as Finalizada
    state "Cancelada" as Cancelada
```

*Figura 1 — Máquina de estados acordada. Los tres estados marcados [TÉCNICO] definen el subflujo que implementa la PWA.*

**Reglas clave (resumen):**

- Códigos de API en snake_case estable: `pendiente`, `asignada`, `reprogramada`, `en_camino`, `en_ejecucion`, `pendiente_conformidad`, `finalizada`, `cancelada`. Etiquetas en español solo en UI.
- Cada transición es un **comando** con `estado_esperado` (si no coincide → 409). El backend pone los timestamps.
- Toda transición hacia atrás lleva **motivo**. El historial es **append-only** (nunca se sobrescribe).
- La conformidad guarda resultado como dato (`conforme`, `conforme_con_observaciones`, `no_conforme`, `sin_firma`), no como estados extra. Registrarla **no cambia el estado**: el admin finaliza.
- Si se reprograma, la evidencia ya capturada **se conserva**; se abre una nueva ejecución.
- Multi-técnico en MVP: **un solo técnico dueño de la ejecución** (el resto solo consulta).
- Cada evento tiene un rol: los de campo (`iniciar_viaje`, `iniciar_trabajo`, `completar_trabajo`) los ejecuta el técnico dueño; el resto, el admin.
- Efectos secundarios (asignación, reprogramación, ejecución, cierre) ocurren dentro del RPC `transicionar_ot`, en la misma transacción que el cambio de estado.
- Eventos canónicos del contrato (`contract/openapi.yaml`): `iniciar_viaje`, `iniciar_trabajo`, `completar_trabajo`, `rechazo_conformidad`, `finalizar`, `cierre_sin_firma`, `asignar`, `confirmar_agenda`, `mover_agenda`, `quitar_ultimo_tecnico`, `reprogramar`, `cancelar`.

## 6. Decisiones cerradas (semana 1)

Cerradas el 2026-12-10 y actualizadas el 2026-12-12 (alcance v2). El registro completo con justificación está en `Decisiones-MVP.md`.

| # | Decisión | Valor |
|---|---|---|
| D1 | Backend | **Supabase** (Postgres + Auth + Storage) |
| D2 | Estrategia | **Contrato + mock primero**, migración a Supabase sin cambiar la API |
| D3 | Objetivo | **Demo end-to-end** para la simulación; no producción |
| D4 | Contrato | **OpenAPI 3.1** en `contract/openapi.yaml` + `seed.json` |
| D5 | Auth | Supabase Auth email/password; roles `admin` \| `tecnico`; **cookies httpOnly** con `@supabase/ssr` + middleware |
| D6 | Offline | Cache de lectura + autosave + outbox con estado visible; sin delta sync |
| D7 | Cierre | Técnico deja en `pendiente_conformidad`; **admin finaliza** (cierre sin firma con motivo) |
| D8 | Cliente ausente | Resultado `sin_firma` / `no_conforme` + motivo obligatorio; decide el admin |
| D9 | Storage | Bucket privado `evidencias`; foto JPEG comprimida (máx. ~1280 px/lado), firma PNG |
| D10 | Checklist | **Seed fijo** por tipo de servicio; sin editor |
| D11 | Agenda | Solapamiento básico por técnico + fecha/ventana |
| D12 | Multi-técnico | Un solo dueño de la ejecución; el resto solo lectura |
| D13 | Alcance | **Una sola PWA Next.js** con rutas por rol: técnico (móvil) y admin (desktop) |
| D14 | Evidencia mínima | Dos puertas: checklist + ≥1 nota para `pendiente_conformidad`; además conformidad para `finalizada`. Fotos recomendadas, no bloqueantes |
| D15 | Zona horaria | Persistir UTC; mostrar en hora local (`America/Bogota` por defecto) |
| D16 | Stack frontend | **Next.js 16 + React + TypeScript + Tailwind** (App Router) |
| D17 | Capa API | **Route Handlers `/api/v1`** con adaptador `mock` \| `supabase` |
| D18 | Offline PWA | **Service worker + IndexedDB + outbox** de comandos, fotos y firma |
| D19 | Metodología y UI | **SDD con OpenSpec 2.4.0** + wireframes en **Pen.dev** |
| D20 | Demo | **PWA en Android Chrome** + admin desktop; **Vercel + Supabase cloud** |

**Consecuencia de alcance:** experiencia admin recortada a 3 pantallas (ver §4), catálogos por seed, dashboard/reportes/recurrencias fuera.

> **Cierre §7/§8.2:** las decisiones D21–D26 (cancelar desde `pendiente_conformidad`, `finalizar` solo admin, efectos dentro del RPC, motivo libre, fotos no bloqueantes e idempotencia persistida) están en `Decisiones-MVP.md` y aplicadas en `contract/schema.sql` y `contract/openapi.yaml`.

## 7. Pantallas del MVP (PWA)

**Técnico (mobile-first, 6):**

1. **Login**
2. **Mis OTs** (lista con estado/prioridad/fecha + indicador de sync)
3. **Detalle de OT** (datos + historial del equipo)
4. **Ejecución** (checklist + notas/mediciones + fotos)
5. **Conformidad** (resumen + datos firmante + firma)
6. **Estado de sincronización** (pendientes/errores/reintento) — puede ser sección dentro de Mis OTs

**Admin (desktop-first, 3):**

1. **Login**
2. **OTs** (listado + alta + asignación)
3. **Detalle de OT** (evidencia + historial + finalizar/cancelar/reprogramar)

> El diseño de referencia vive en `design/fieldflow.pen` (Pen.dev), con la misma paleta de esta documentación.

## 8. Guion de demo (criterio de éxito)

1. Admin crea/asigna una OT al técnico (experiencia admin de la PWA).
2. Técnico abre la PWA instalada en el celular, inicia sesión y ve la OT en “Hoy”.
3. **Modo avión**: la OT sigue visible con cliente, dirección, equipo e historial (cache en IndexedDB).
4. Marca **En camino** → queda en cola local.
5. Marca **En ejecución**.
6. Completa checklist, agrega 2 fotos, nota y medición.
7. Registra conformidad: nombre, cargo, observación, **firma**.
8. Pasa a **Pendiente de conformidad**.
9. Vuelve la conexión: la cola sincroniza y muestra “sincronizado”.
10. En la experiencia admin, el admin ve la OT en **Pendiente de conformidad**, revisa evidencia y firma, y la **finaliza**.
11. El historial del equipo queda actualizado con la intervención.

## 9. Definition of Done (MVP)

- La demo arranca con una OT **creada y asignada desde la experiencia admin** (no con inserts manuales).
- El flujo completo de la demo pasa en una **PWA instalada en Android Chrome**.
- Funciona en modo avión (app shell + lectura desde IndexedDB + captura + outbox) y sincroniza al volver la red.
- Ninguna evidencia se pierde al cerrar la PWA o recargar la página.
- Permisos por rol aplicados en rutas y layouts (técnico solo ve sus OTs y sus transiciones).
- El **contrato** (`contract/openapi.yaml`) no cambió sin actualizar mock y esquema.
- El **seed** (`contract/seed.sql`) reproduce la demo desde cero en un proyecto limpio.
- El mock y Supabase aplican las mismas reglas (409, motivo obligatorio, append-only) detrás de `/api/v1`.
- `pnpm lint`, `pnpm typecheck` y `pnpm test` en verde; `openspec validate mvp-v1 --strict` sin errores.
- README con setup, arquitectura y decisiones.

## 10. Estado del proyecto y artefactos

**Etapa 0 (contrato) completada el 2026-12-10. Alcance v2 cerrado el 2026-12-12.**

| Artefacto | Estado |
|---|---|
| `contract/openapi.yaml` | Contrato OpenAPI 3.1 · 12 endpoints + auth por cookie · validado con Redocly |
| `contract/schema.sql` | DDL Supabase: tablas, RLS, RPC `transicionar_ot`, triggers y guards |
| `contract/seed.json` / `seed.sql` | Dataset de demo estable (3 OTs, 1 finalizada con historial) |
| `docs/adr/0001..0005` | Contrato, auth, offline, storage y PWA |
| `Decisiones-MVP.md` | D1–D26 + alcance final v2 |
| `design/fieldflow.pen` | Wireframes técnico + admin (Pen.dev) — pendiente 13-dic |
| `openspec/changes/archive/2026-12-29-mvp-v1` | Specs EARS, design y tasks para arrancar el lunes — pendiente 13-dic |
| `diagramas/` | DER, estados, flujos y arquitectura (PNG + Mermaid) |

**Verificado:** `schema.sql` + `seed.sql` corren en Postgres 15 limpio; probados transición válida, conflicto 409, motivo obligatorio, historial inmutable y solapamiento de agenda.

## 11. Siguiente paso

**Etapa 1 — OpenSpec + scaffold Next.js + auth**

1. Cerrar el cambio `mvp-v1` y validarlo con `openspec validate --strict`.
2. Crear `web/` con Next.js 16 + TypeScript + Tailwind.
3. Proyecto Supabase + `schema.sql` + `seed.sql`.
4. Auth con `@supabase/ssr`, middleware, login/logout y guardas por rol.
5. `/api/v1/health` + adaptador mock leyendo `contract/seed.json`.
6. Vertical slice: Login → Mis OTs.

Después: detalle y transiciones → ejecución → conformidad → offline PWA → admin (crear/asignar/cierre) → Supabase real + demo.