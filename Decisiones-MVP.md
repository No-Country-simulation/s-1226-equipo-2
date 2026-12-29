# FieldFlow — Decisiones cerradas y alcance MVP

> ⚠ **ADR-0006 (2026-12-19) supersede el backend de este documento para la entrega actual.**
> Backend = **Java (Spring Boot)**, no Supabase. Auth = tabla `usuario` + Spring Session
> (no `@supabase/ssr`). Storage real, RLS y RPC `transicionar_ot` = fase diferida;
> la lógica de transiciones vive en Java. Secciones D1, D2 (mitad Supabase), D4 (mitad
> Supabase), D5, D9, D17 (mitad supabase), D20 y §2.2 se leen como **fase post-demo**.
> Fuente: `docs/adr/0006-backend-java-demo-mock.md`. Contrato vigente: `contract/openapi.yaml` 0.2.2.

> Documento derivado de `FieldFlow-MVP.md` §6 y `FieldFlow-Referencia.md` §15.
> Cierra las preguntas abiertas antes de fijar el alcance y empezar a codear el contrato.
>
> **Contexto de ejecución:** 1 solo desarrollador · frontend Next.js (PWA) · backend Supabase · contrato + mock primero · SDD con OpenSpec · entrega de simulación (No Country).
>
> Última actualización: 2026-12-12 (alcance v2 + cierre de ambigüedades §7 y huecos §8.2; D21–D26).

## 1. Decisiones cerradas

| # | Decisión | Valor acordado | Fuente |
|---|---|---|---|
| D1 | Backend final | **Supabase** (Postgres + Auth + Storage) | Sesión |
| D2 | Estrategia de arranque | **Contrato + mock primero**, migración a Supabase posterior sin cambiar la API | Sesión |
| D3 | Objetivo de la entrega | **Demo end-to-end** para No Country; no calidad de producción | Sesión |
| D4 | Contrato y ownership | **OpenAPI 3.1 versionado** en `contract/openapi.yaml` + `contract/seed.json`. El mock lo sirve; Supabase replica tablas + RPC `transicionar_ot` | §6#1, §15#1 |
| D5 | Auth y roles | **Supabase Auth** email/password. Roles `admin` \| `tecnico` en perfil. Sesión en **cookies httpOnly** gestionadas con `@supabase/ssr` y refresh en middleware | §6#2, §15#5-6 |
| D6 | Nivel de offline | **Cache de lectura + autosave local + cola de reintentos** con estado visible. Sin delta sync ni resolución compleja | §6#3, §15#2 |
| D7 | Quién finaliza la OT | Técnico deja en `pendiente_conformidad`; **admin finaliza**. Cierre admin sin firma → resultado `sin_firma` + motivo | §6#5, §15#4 |
| D8 | Cliente ausente / sin firma | Conformidad con resultado `sin_firma` o `no_conforme` + **motivo obligatorio**. El admin decide cierre o reprogramación | §15#8 |
| D9 | Storage de fotos y firma | **Supabase Storage**, bucket privado `evidencias`. Foto JPEG comprimida en el navegador (máx. ~1280 px/lado); firma **PNG**; URLs firmadas | §6#4, §15#7 |
| D10 | Plantilla de checklist | **Seed fijo** en BD (1 plantilla de mantenimiento correctivo, ~5 ítems). Sin editor en web | §6#6, §15#12 |
| D11 | Validación de agenda | **Solapamiento básico** por técnico + fecha/ventana. Sin optimización de rutas | §6#7 |
| D12 | Multi-técnico | **Un solo técnico dueño de la ejecución**. Otros asignados: solo lectura | §15#10 |
| D13 | Alcance de la app | **Una sola PWA Next.js** con dos experiencias por rol: técnico (móvil, ejecución) y admin (desktop, backoffice). Misma sesión y backend | §15#3 |
| D14 | Evidencia mínima | **Dos puertas:** para `pendiente_conformidad`, checklist completo + **≥1 nota/observación**; para `finalizada`, además **conformidad registrada** (firma o `sin_firma`/`no_conforme` con motivo). Fotos recomendadas, no bloqueantes | §8.5, §15#9 |
| D15 | Zona horaria | Persistir en **UTC**; mostrar en hora local del dispositivo (`America/Bogota` por defecto). Ventanas como rango horario local | §15#11 |
| D16 | Stack frontend | **Next.js 16 + React + TypeScript + Tailwind**, App Router. Una sola app instalable como PWA | Sesión 12-dic |
| D17 | Capa API | **Route Handlers `/api/v1`** que implementan el OpenAPI, con adaptador `mock` (seed) y `supabase`. La UI nunca habla con Postgres directo | Sesión 12-dic |
| D18 | Offline PWA | **Service worker** (app shell) + **IndexedDB** (OTs, borradores) + **outbox** de comandos, fotos y firma con `Idempotency-Key` y estado visible | Sesión 12-dic |
| D19 | Metodología y diseño | **SDD con OpenSpec 2.4.0** (constitución, specs EARS, design, tasks) y wireframes en **Pen.dev** (`.pen`) | Sesión 12-dic |
| D20 | Demo y despliegue | PWA instalada en **Android Chrome** + admin en desktop; **Vercel + Supabase cloud**; local como respaldo | Sesión 12-dic |
| D21 | Cancelación desde conformidad | Se permite `pendiente_conformidad → cancelada` con **motivo obligatorio**; cierra asignaciones/ejecución abierta y conserva evidencia | Cierre §7/§8.2 |
| D22 | Evento `finalizar` | **Solo admin** `pendiente_conformidad → finalizada`. `registrar_conformidad` deja de ser transición y es solo `POST` de datos; `cierre_sin_firma` queda como evento explícito para `sin_firma` + motivo | Cierre §8.2 |
| D23 | Escrituras transaccionales | El RPC `transicionar_ot` aplica efectos de `asignar`, `confirmar_agenda`, `mover_agenda`, `iniciar_trabajo`, `completar_trabajo`, `reprogramar`, `rechazo_conformidad`, `finalizar` y `cancelar`; no hay endpoints de escritura separados. Incluye guarda **evento→rol** y **evento→transición** | Cierre §8.2 |
| D24 | Motivo de reprogramación | **Texto libre** en el MVP (`motivo`); el enum tipificado queda post-MVP | Cierre §8.2 |
| D25 | Fotos no bloqueantes | `completar_trabajo` no exige foto; `tipo_servicio.requiere_foto` es recomendación de UI/negocio. El cierre exige conformidad, no foto | Cierre §8.5 |
| D26 | Idempotencia persistida | La implementación Supabase guarda `Idempotency-Key` en `public.idempotencia`; un reintento devuelve la OT sin duplicar historial ni efectos | Cierre §8.6 |

## 2. Alcance MVP final

### 2.1 Frontend único — PWA Next.js

Una sola aplicación Next.js con dos experiencias por rol (route groups `(tecnico)` y `(admin)`), misma sesión, mismo backend y mismo design system.

**Técnico (mobile-first) — Must**

1. Login con rol técnico + sesión persistente por cookie.
2. Mis OTs (hoy/semana, filtro por estado).
3. Detalle de OT (cliente, sede, dirección + referencia, equipo, tipo, prioridad, ventana, descripción, técnicos asignados).
4. Historial del equipo (solo lectura).
5. Transiciones: `en_camino → en_ejecucion → pendiente_conformidad`.
6. Ejecución: checklist, notas, mediciones, observaciones, fotos (cámara del navegador + compresión en canvas).
7. Conformidad: firma en canvas + nombre/cargo + comentario + resultado.
8. Offline: service worker, cache de lectura en IndexedDB, autosave de borradores y outbox con estado visible.

**Admin (desktop-first) — Must**

1. Login + rol admin.
2. Crear OT y asignar técnico (con validación de solapamiento).
3. Detalle de OT: evidencia, firma, historial y acciones de finalizar/cancelar/reprogramar.

**Won't:** CRUD de catálogos, recurrencias, agenda editable, dashboards, reportes, notificaciones push, roles granulares, sync delta con conflictos complejos.

> **Cambio respecto de la v1:** se retira Flutter. El técnico usa la PWA instalada en el celular; el admin, la misma PWA en desktop. El catálogo se siembra con el dataset de demo.

### 2.2 Backend y capa API

- Tablas Postgres (snake_case) según `contract/schema.sql`.
- **Una** función transaccional `transicionar_ot(...)` con validación de `estado_esperado` y escritura append-only del historial.
- RPC de agenda: validación de solapamiento por técnico.
- Auth con roles `admin`/`tecnico`, cookies httpOnly y RLS por rol.
- Storage bucket `evidencias` privado.
- **Route Handlers `/api/v1`** que implementan `contract/openapi.yaml` con dos adaptadores intercambiables: `mock` (lee `contract/seed.json`) y `supabase`. La UI solo consume `/api/v1`.

> **Mientras exista el mock, Supabase no se toca.** El mock implementa las mismas reglas en memoria y se activa con `API_MODE=mock`.

## 3. Reglas de negocio cerradas

1. **Estados canónicos:** `pendiente`, `asignada`, `reprogramada`, `en_camino`, `en_ejecucion`, `pendiente_conformidad`, `finalizada`, `cancelada`.
2. Toda transición es un **comando** con `estado_esperado`; si no coincide → **409**.
3. Los timestamps los pone el backend (UTC).
4. Toda transición hacia atrás exige `motivo`.
5. Historial **append-only**: nunca se sobrescribe.
6. La conformidad guarda **resultado como dato** (`conforme`, `conforme_con_observaciones`, `no_conforme`, `sin_firma`), no como estado extra.
7. Reprogramar **conserva** la evidencia y abre una nueva ejecución.
8. Sync de comandos con `Idempotency-Key`; reintentos con backoff.

## 4. Riesgos aceptados (conscientes, para la entrega)

| Riesgo | Mitigación aceptada |
|---|---|
| Un solo dev, 4 semanas | Experiencia admin recortada a 3 pantallas; catálogos por seed; sin delta sync |
| Fotos pesadas en campo | Compresión obligatoria antes de subir; límite de 1280 px/lado |
| Conflictos de estado offline | `estado_esperado` + 409 + cola visible; sin merge automático |
| Firma sin valor legal | Se declara “conformidad operativa”, no firma digital certificada |
| Reloj del dispositivo | Timestamps del servidor; la PWA solo muestra |

## 5. Pendiente fuera de este MVP (post-entrega)

Recurrencias (RF-09), editor de plantillas, dashboards/KPIs, reportes, notificaciones push, roles granulares, auditoría avanzada, resolución fina de conflictos offline.

## 6. Orden de implementación

| Etapa | Contenido | Estado |
|---|---|---|
| 0 | Decisiones + OpenAPI + `schema.sql` + seed + ADRs | ✅ Cerrada (2026-12-10) |
| 0.5 | Alcance v2 (Next.js PWA + SDD) y PDFs para el equipo | ✅ Cerrada (2026-12-12) |
| 1 | OpenSpec `mvp-v1` + scaffold Next.js + auth + Login/Mis OTs | Siguiente (lun 14) |
| 2 | Detalle + historial + transiciones + ejecución + conformidad | Pendiente |
| 3 | Offline PWA (SW + IndexedDB + outbox) y pulido | Pendiente |
| 4 | Supabase real + admin (crear/asignar/cierre) + demo | Pendiente |

**Regla de avance:** cada etapa se cierra contra el contrato, no contra supuestos. Si cambia una regla, se actualiza primero `contract/openapi.yaml` y `contract/schema.sql`.

## 7. Artefactos del alcance v2

| Artefacto | Verificación |
|---|---|
| `contract/openapi.yaml` | Redocly lint en verde (1 warning cosmético de server localhost); sesión por cookie |
| `contract/seed.json` | JSON válido |
| `contract/schema.sql` + `seed.sql` | Ejecutados en Postgres 15 limpio; 3 OTs sembradas |
| Reglas de transición | Probadas: 409 por `estado_esperado`, motivo obligatorio, append-only, solapamiento |
| `docs/adr/0001..0005` | Contrato, auth, offline, storage y PWA |
| `AGENTS.md` + `openspec/changes/archive/2026-12-29-mvp-v1` | Constitución y cambio `mvp-v1` (specs EARS, design, tasks) — pendiente 13-dic |
| `design/fieldflow.pen` | Wireframes de las pantallas técnico y admin — pendiente 13-dic |
