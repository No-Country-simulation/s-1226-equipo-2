# Contrato y esquema — FieldFlow

Artefactos de la **Etapa 0** (ver `../Decisiones-MVP.md`). La capa `/api/v1` de la
PWA usa un adaptador `mock` (lee `seed.json`) mientras el backend Java no está
listo; después cambia a `remote` contra `API_BASE_URL`. Ningún adaptador define
reglas propias: la fuente de verdad es `openapi.yaml` **0.2.2**. `schema.sql`/`seed.sql` se
conservan como referencia de las reglas de negocio, no se aplican en la entrega
demo. La PWA nunca habla con Postgres directo.

> **Backend Java (ADR-0006, fase actual):** las reglas de la tabla de abajo se
> implementan en servicios Java (`TransicionService` y cía.), no en SQL. El
> backend usa sus propias migraciones Flyway (`V1__auth.sql`, `V2__dominio.sql`,
> `V3__seed.sql`): la tabla de identidad es **`usuario`** + `spring_session`
> (no `perfil` + `auth.users` de Supabase) y no hay RLS. `schema.sql` sigue
> siendo la referencia de las reglas.

| Archivo | Propósito |
|---|---|
| `openapi.yaml` | Contrato OpenAPI 3.1 de la API (fuente de verdad, v0.2.2) |
| `seed.json` | Dataset de demo que consume el mock (campos alineados al contrato: `ventana_*`, `id` en checklist, `conformidad.ejecucion_id`) |
| `schema.sql` | DDL de Supabase (tablas, RLS, RPC de transición) — referencia, no se aplica |
| `seed.sql` | Mismo dataset para Supabase — referencia |

## Uso del seed desde el front (modo mock)

`seed.json` es consumido por `web/` cuando `API_MODE=mock`: el adaptador lee
usuarios, OTs, asignaciones, historial, ejecuciones y plantillas de checklist de
este archivo. Para probar la demo:

- `admin@fieldflow.demo` / `FieldFlow123!` → área `(admin)`.
- `carlos.tecnico@fieldflow.demo` / `FieldFlow123!` → área `(tecnico)`.
- `andrea.tecnico@fieldflow.demo` / `FieldFlow123!` → área `(tecnico)`.

Cuando el backend Java esté disponible, se usa `API_MODE=remote` y `API_BASE_URL`;
no hace falta tocar la UI ni el seed.

## Orden de aplicación en Supabase (referencia histórica, no vigente en la demo)

1. Crear el proyecto.
2. Ejecutar `schema.sql` en el SQL Editor.
3. Crear los usuarios en **Authentication**:
   - `admin@fieldflow.demo` / `FieldFlow123!`
   - `carlos.tecnico@fieldflow.demo` / `FieldFlow123!`
   - `andrea.tecnico@fieldflow.demo` / `FieldFlow123!`
4. Ejecutar `seed.sql` (resuelve los UUID reales desde `auth.users`).

## Sesión en la PWA

`POST /auth/login` abre la sesión en **cookies httpOnly** y devuelve el perfil con
su rol. En modo `mock` la cookie la firma la PWA; en modo `remote` la emite el
backend Java. El cliente no recibe tokens. `POST /auth/logout` cierra la sesión y
`GET /auth/me` devuelve el perfil actual para las guardas de layout.

## Reglas que el mock debe replicar

| Regla | Implementación Supabase (referencia) | Implementación backend Java |
|---|---|---|
| `estado_esperado` distinto → **409** | RPC `transicionar_ot` (errcode `P0409`) | `TransicionService` → `EstadoConflictoException` |
| Evento hacia atrás sin `motivo` → error | `evento_exige_motivo` | validación Java en `TransicionService` |
| Evento que no corresponde al par de estados → error | `evento_transicion_valida(...)` | matriz evento→par en Java |
| Evento de campo ejecutado por quien no es dueño → **403** | Guarda evento→rol en `transicionar_ot` | validación rol/dueño en `TransicionService` |
| Reintento con la misma `Idempotency-Key` → misma respuesta | Tabla `idempotencia` + RPC | tabla `idempotencia` + `IdempotencyService` |
| Historial inmutable | Trigger `historial_append_only` | trigger `proteger_historial` en `V2__dominio.sql` |
| Un solo técnico dueño de la ejecución | Índice único parcial `asignacion_un_dueno_por_ot` | índice parcial en `V2__dominio.sql` |
| Solapamiento de agenda | `agenda_tiene_conflicto(...)` | consulta overlap en `OtService` |
| Asignar/reasignar/mover agenda | `asignar_tecnico(...)` invocado por el RPC | efecto del evento en `TransicionService` |
| Evidencia mínima para `pendiente_conformidad` | `validar_trabajo_para_conformidad(...)` (checklist + nota; fotos recomendadas) | puerta 1 en evento `completar_trabajo` |
| Evidencia mínima para `finalizada` | `validar_cierre_ejecucion(...)` (lo anterior + conformidad) | puerta 2 en `finalizar`/`cierre_sin_firma` |
| Técnico solo sus OTs | RLS sobre `asignacion_ot` / `orden_trabajo` | `GET /me/ots` filtra por asignación activa |

## `sync_estado` — 4 valores (contrato) vs 5 (wireframes)

El contrato (`openapi.yaml`, `schema.sql`) define **4 valores**:
`guardado_local | enviando | sincronizado | error`. Los wireframes/tasks de UI
mencionan 5 (`guardado_local | pendiente | sincronizando | sincronizado | error`).
Mapeo (los 5 son estados del **outbox de la PWA**, no del API):

| UI (PWA) | API / contrato |
|---|---|
| `pendiente` | `guardado_local` |
| `sincronizando` | `enviando` |
| `sincronizado` | `sincronizado` |
| `error` | `error` |

El backend no calcula `sync_estado`: en `OTResumen` devuelve valores fijos
(`sincronizado: true`, `sync_estado: sincronizado`) porque la PWA es la dueña
del indicador.

## Endpoints `/sync/*` — stubs intencionales

`GET /sync/cambios` responde **501** y `POST /sync/cambios/{id}/reintentar`
responde **404** en el backend Java actual: son stretch del contrato, la demo
no los consume. Ver ADR-0006.

## Usuarios de demo

El perfil de cada usuario se crea en `seed.sql` con su rol. La contraseña es solo
para la demo; cámbiala antes de cualquier entorno compartido.

## Verificación hecha

- `openapi.yaml` valida con Redocly (solo warning cosmético del `server` localhost).
- `schema.sql` + `seed.sql` se ejecutaron en un Postgres limpio (18.6, con stubs
  de `auth`/`storage`): 3 OTs sembradas.
- Probado en ese Postgres: camino feliz completo, `409` por `estado_esperado`,
  `motivo` obligatorio, guarda evento→rol, idempotencia, rechazo de conformidad
  con nueva ejecución, cierre sin firma, cancelación desde
  `pendiente_conformidad`, historial append-only y solapamiento de agenda.
- La conformidad se registra como dato: no hay transición
  `registrar_conformidad`; el cierre lo ejecuta el admin con `finalizar` o
  `cierre_sin_firma`.
