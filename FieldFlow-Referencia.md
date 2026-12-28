> Documento de trabajo para alinear al equipo (Frontend, Backend y Product) sobre el problema, el alcance y el modelo de estados de la Orden de Trabajo.
>
> **Fuentes:** brief `FieldFlow.pdf`, `Requerimientos.pdf` (RF/RNF) y `Diagrama DER.pdf` entregados por No Country.
>
> **Versión corta para kickoff:** `FieldFlow-MVP.md` / `FieldFlow-MVP.pdf`.
>
> **Diagramas:** están escritos en Mermaid dentro de este archivo. Si tu visor no los renderiza, usá el PDF o las imágenes de la carpeta `diagramas/`.
>
> **Estado: alcance v2 + cierre §7/§8.2 (2026-12-12).** Una sola **PWA Next.js** para técnico y admin; Supabase como backend. El presente documento conserva el análisis y los diagramas; el registro de decisiones y el alcance final están en `Decisiones-MVP.md`. Contrato, esquema y seed: `contract/`.

## Ficha del documento

| Campo | Valor |
|---|---|
| Proyecto | FieldFlow — Sistema de Gestión de Operaciones Técnicas en Campo |
| Simulación | No Country · 4 semanas |
| Disciplinas | Frontend (Next.js PWA), Backend (Supabase/Postgres), Product Engineer |
| Metodología | SDD con OpenSpec 2.4.0 |
| Diseño de interfaz | Pen.dev |
| Versión | 1.3 (alcance v2 + cierre de ambigüedades §7/§8.2) |
| Fecha | 12 de diciembre de 2026 |
| Audiencia | Equipo de desarrollo y liderazgo técnico |
| Objetivo | Entender el problema, acordar alcance por disciplina y validar la máquina de estados de la OT antes de codificar |

## 0. Resumen ejecutivo

FieldFlow centraliza la **planificación, ejecución y trazabilidad** de servicios técnicos en campo. Hoy esa operación vive repartida entre planillas, mensajes, llamadas y registros sueltos de cada técnico; el sistema la convierte en una **fuente única de información**.

La cadena que ordena todo el producto es:

`Cliente → Sede → Equipo → Orden de Trabajo → Asignación → Agenda → Intervención → Evidencia → Conformidad → Historial`

El criterio de éxito del brief es concreto: **una persona toma una OT y, sin buscar en otros sistemas, conoce el cliente, la ubicación y el equipo, el técnico asignado, el estado del servicio y el registro completo de la intervención** (checklist, fotos, notas, conformidad e historial).

**Alcance de la PWA (técnico):** login por rol, “mis OTs”, detalle con historial del equipo, transiciones de estado del técnico, ejecución en campo (checklist, mediciones, notas, fotos), conformidad con firma y funcionamiento offline-first. La misma app, con layout desktop, cubre la experiencia admin (crear/asignar/cerrar).

**Decisiones que este documento propone:**

1. **Una sola app Next.js instalable como PWA**, con rutas y layouts por rol; se retira Flutter.
2. Máquina de estados de 8 estados (los 7 del brief + `cancelada`), con **códigos estables** en inglés/snake_case y etiquetas en español solo en UI.
3. Toda transición es un **comando con actor, guarda y efecto secundario** declarados.
4. El historial de estados y la evidencia son **append-only**; la PWA nunca sobrescribe historial.
5. La conformidad no genera estados extra: el resultado (`conforme`, `con_observaciones`, `no_conforme`, `sin_firma`) es **dato**.
6. Offline se resuelve con **service worker + IndexedDB + outbox idempotente**, no con “reintentar y ver qué pasa”.

## 1. El problema

Una empresa presta servicios técnicos y de mantenimiento a clientes con varias sedes, instalaciones y equipos que requieren atención periódica, reparaciones o intervenciones puntuales. La operación involucra varias etapas y personas: administración recibe o detecta la necesidad, genera una Orden de Trabajo (OT), define el tipo de servicio y asigna un técnico. El técnico trabaja fuera de la oficina y necesita la información del trabajo **y** dejar registro de lo que hizo.

El brief es explícito: *“el problema no está únicamente en coordinar técnicos, sino en conectar la planificación del trabajo con lo que realmente ocurre en campo y mantener evidencia de cada intervención”*.

| Dolor | Cómo se ve hoy | Consecuencia | Qué lo resuelve |
|---|---|---|---|
| **Falta de trazabilidad** | Datos repartidos entre administración, técnico y registros propios | No se reconstruye una intervención de punta a punta | Estados de OT con historial de cambios append-only |
| **Información dispersa** | Cliente, ubicación, equipo, instrucciones y fotos en canales distintos | El técnico llega sin el contexto completo | Ficha de OT unificada con cliente, sede, equipo y checklist |
| **Planificación manual** | Asignaciones por llamada/planilla sin ver disponibilidad ni agenda | Malas asignaciones, demoras, agenda rota | Módulo de agenda y asignación (web) |
| **Seguimiento difuso** | No hay estado centralizado por OT | No se sabe qué está pendiente, en curso o frenado | Estado centralizado + historial de transiciones |
| **Sin evidencia del trabajo** | Fotos y notas sueltas o perdidas | No se puede demostrar lo realizado ni reclamar conformidad | Evidencia atada a la ejecución: checklist, fotos, mediciones, notas y firma |
| **Historial por equipo inexistente** | Cada mantenimiento se registra aislado | No se detectan fallas recurrentes ni se planifica preventivo | Historial cronológico por equipo + recurrencias |

La pregunta que el sistema debe responder rápido: **¿qué cliente solicitó el servicio, dónde está el equipo, qué trabajo debía realizarse, qué técnico fue asignado, qué se hizo, cuándo, qué evidencia existe y cuál es el estado actual del equipo?**

## 2. El modelo mental: la cadena de trazabilidad

| Eslabón | Entidad | Por qué importa |
|---|---|---|
| Cliente | `CLIENTE` | Dueño del servicio y de la relación comercial |
| Sede | `SEDE` | Ubicación física donde hay que ir (dirección + referencia de acceso) |
| Equipo | `EQUIPO` | Activo intervenido; acumula historial y mantenimientos |
| Orden de Trabajo | `ORDEN_TRABAJO` | Unidad de planificación y seguimiento |
| Asignación | `ASIGNACION_OT` | Quién va y en qué ventana horaria |
| Agenda | `ASIGNACION_OT` | Cuándo, con disponibilidad y prioridad |
| Intervención | `EJECUCION_INTERVENCION` | Lo que realmente pasó en campo |
| Evidencia | `CHECKLIST_RESPUESTA`, `EVIDENCIA_FOTO` | Prueba de lo realizado |
| Conformidad | `CONFORMIDAD_CLIENTE` | Aceptación del cliente |
| Historial | `HISTORIAL_ESTADO_OT` + ejecuciones | Trazabilidad y mantenimiento preventivo |

Entender esta cadena equivale a entender el proyecto: es a la vez el modelo de datos, la navegación de la PWA y el guion de la demo.

## 3. Actores y responsabilidades

| Actor | Dónde opera | Qué hace | Qué no hace |
|---|---|---|---|
| Administración / backoffice | **PWA Next.js** (desktop) | Crea catálogos (por seed) y OTs, asigna y reprograma técnicos, hace seguimiento, cancela, cierra | No ejecuta trabajo de campo |
| Técnico | **PWA Next.js** (móvil, instalada) | Consulta sus OTs, inicia viaje y trabajo, registra evidencia, obtiene firma | No crea OTs ni asigna técnicos |
| Cliente / responsable de sede | En sitio, sin app | Recibe el servicio, firma conformidad y deja observaciones | No opera el sistema |
| Supervisor (opcional) | PWA (desktop) | Revisa agenda, reasigna, autoriza cierres sin firma | — |

> **Regla de producto:** es **una sola aplicación** con dos experiencias. La del técnico es una herramienta de **ejecución** mobile-first, no un backoffice reducido; la del admin es backoffice desktop-first. Cada pantalla de administración que se agregue al layout técnico es alcance que se le quita a la calidad de la ejecución y del offline.

## 4. Alcance por disciplina (requerimientos funcionales)

| ID | Requerimiento | Prioridad MVP | Dueño principal | Nota para la PWA |
|---|---|---|---|---|
| RF-01 | Gestionar Clientes, Sedes/Instalaciones y Equipos | Alta | Admin | Solo lectura, en contexto de OT |
| RF-02 | Tipos de Servicio y plantillas de Checklist | Media-Alta | Admin | Consume la plantilla; no la edita |
| RF-03 | Crear OT (cliente, sede, equipo, tipo, prioridad, ventana, duración) | Alta | Admin | — |
| RF-04 | Asignar/reasignar técnicos con disponibilidad, agenda y prioridad | Alta | Admin | Ve la asignación; puede solicitar reprogramación |
| RF-05 | Estado centralizado de la OT con trazabilidad | Alta | Ambos | Dispara el subconjunto del técnico |
| RF-06 | **Ejecución en campo**: checklist, mediciones, notas, observaciones, fotos | Alta | **Técnico** | Núcleo de la experiencia móvil |
| RF-07 | **Conformidad o firma del cliente** al cerrar | Alta | **Técnico** | Núcleo de la experiencia móvil |
| RF-08 | Vista unificada de OT y Equipo + historial cronológico | Alta (criterio de éxito) | Ambos | Lectura del historial del equipo |
| RF-09 | Recurrencias y fechas de mantenimiento preventivo | Media | Admin / backend | Opcional: ver próximos mantenimientos |

> **Alcance mínimo admin del MVP:** RF-01, RF-02, RF-03, RF-04, RF-05 (lado administración) y RF-08 (consulta y cierre). El detalle de alcance, pantallas y dependencias está en `FieldFlow-MVP.md`.

**Subgrafo técnico de la máquina de estados:** `asignada → en_camino → en_ejecucion → pendiente_conformidad`, más registrar evidencia y conformidad. Crear, asignar, reprogramar, cancelar y finalizar son del admin. Esto reduce la superficie y permite concentrarse en RNF-01 y RNF-04.

**Fuera de alcance técnico (explícito):** CRUD de catálogos, asignación/reasignación, configuración de recurrencias, reportes y dashboards.

## 5. Requerimientos no funcionales y su implicancia

| ID | Qué pide | Implicancia concreta | Cómo se verifica |
|---|---|---|---|
| RNF-01 | Usabilidad y ergonomía en campo, mobile-first | Flujo de ejecución en pocos taps, botones grandes, legible a pleno sol, operable con una mano | Prueba de usabilidad con el flujo completo en un celular |
| RNF-02 | Rendimiento en Next.js (Server Components, paginación, skeletons) | Aplica a **toda la PWA**: server components para el admin, client components y cache para la experiencia técnico | Revisión de la PWA en desktop y móvil |
| RNF-03 | Integridad y trazabilidad de datos | Cada evidencia atada a OT + equipo + técnico; historial append-only; sin datos huérfanos | Modelo de datos + tests de integridad |
| RNF-04 | Resiliencia con conectividad irregular | Local-first en la PWA: service worker, IndexedDB, autosave, outbox y feedback de guardado, sin pérdida de datos | Demo en modo avión y con red intermitente |
| RNF-05 | Seguridad y control de acceso por rol | Login, guardas de ruta y layout, permisos por transición, **sesión en cookies httpOnly** y RLS en Supabase | Matriz de permisos + pruebas por rol |
| RNF-06 | Mantenibilidad y claridad de código | Arquitectura modular, separación presentación/estado/datos, tipado consistente | Revisión de arquitectura y lint |

> RNF-02 se redactó para el equipo web; con la PWA única aplica tanto al backoffice como a la ejecución en campo. Los RNF críticos para la experiencia técnico siguen siendo **01, 03, 04 y 05**.

## 6. Modelo de datos (DER)

```mermaid
erDiagram
    CLIENTE ||--o{ SEDE : tiene
    SEDE ||--o{ EQUIPO : alberga
    CLIENTE ||--o{ ORDEN_TRABAJO : solicita
    SEDE ||--o{ ORDEN_TRABAJO : ubica
    EQUIPO ||--o{ ORDEN_TRABAJO : involucra
    TIPO_SERVICIO ||--o{ ORDEN_TRABAJO : clasifica
    ORDEN_TRABAJO ||--o{ ASIGNACION_OT : asigna
    PERFIL ||--o{ ASIGNACION_OT : recibe
    ORDEN_TRABAJO ||--o{ HISTORIAL_ESTADO_OT : registra
    ORDEN_TRABAJO ||--o{ EJECUCION_INTERVENCION : tiene
    EJECUCION_INTERVENCION ||--o{ CHECKLIST_RESPUESTA : incluye
    EJECUCION_INTERVENCION ||--o{ EVIDENCIA_FOTO : adjunta
    EJECUCION_INTERVENCION ||--o| CONFORMIDAD_CLIENTE : cierra
    EQUIPO ||--o{ RECURRENCIA_MANTENIMIENTO : programa
    TIPO_SERVICIO ||--o{ RECURRENCIA_MANTENIMIENTO : aplica
```

*Figura 1 — Modelo de datos simplificado del DER (los campos clave se detallan en las tablas 6.1 y 6.2).*

> **Nota de alcance:** `PERFIL` es la tabla de dominio sobre `auth.users` (Supabase Auth) y contiene el rol `admin|tecnico`; no existe `USUARIO_TECNICO` ni una tabla de credenciales. `RECURRENCIA_MANTENIMIENTO` (RF-09) queda **fuera del MVP** y no está en `contract/schema.sql`.

### 6.1 Entidades y quién escribe

| Entidad | Rol | Escribe |
|---|---|---|
| `CLIENTE`, `SEDE`, `EQUIPO` | Catálogo y activos | Web |
| `TIPO_SERVICIO` | Clasificación del trabajo | Web |
| `ORDEN_TRABAJO` | Unidad de planificación y seguimiento | Admin (la PWA técnico solo cambia `estado_actual` vía transición) |
| `ASIGNACION_OT` | Técnico(s) y ventana agendada | Admin |
| `HISTORIAL_ESTADO_OT` | Trazabilidad de estados | Backend, a partir de comandos |
| `EJECUCION_INTERVENCION` | Registro real del trabajo | **PWA técnico** |
| `CHECKLIST_RESPUESTA` | Ítems respondidos | **PWA técnico** |
| `EVIDENCIA_FOTO` | Fotos de respaldo | **PWA técnico** |
| `CONFORMIDAD_CLIENTE` | Firma y aceptación | **PWA técnico** |
| `RECURRENCIA_MANTENIMIENTO` | Planificación preventiva **post-MVP (RF-09)** | Web / backend |
| `PERFIL` | Identidad de dominio y rol (`admin`/`tecnico`) sobre `auth.users` | Supabase Auth / backend |

### 6.2 Reglas de integridad

- Una OT puede tener **varios técnicos** (`ASIGNACION_OT`), pero para el MVP **un solo técnico es dueño de la ejecución** (`es_dueno=true`, único parcial por OT activa); el resto solo consulta. Regla cerrada (D12).
- Una OT puede tener **varias ejecuciones** (reprogramaciones, retrabajos); la conformidad cierra **una** ejecución.
- `EQUIPO.ultimo_mantenimiento_at` lo actualiza el backend al finalizar una OT. `EQUIPO.proximo_mantenimiento_at` queda **null en el MVP**: depende de recurrencias (RF-09), que está fuera de alcance.
- Los `timestamp` del historial los pone **el servidor**. El reloj del dispositivo no es confiable y rompe la trazabilidad.
- El historial de estados **se agrega, nunca se actualiza ni se borra**.
- Cada evento tiene **actor permitido** (técnico dueño o admin) y un único par `(estado_anterior, estado_nuevo)`; el backend rechaza cualquier combinación distinta.

### 6.3 Enums propuestos

| Campo | Valores |
|---|---|
| `prioridad` / `criticidad` | `baja`, `media`, `alta`, `critica` |
| `estado_actual` (OT) | `pendiente`, `asignada`, `reprogramada`, `en_camino`, `en_ejecucion`, `pendiente_conformidad`, `finalizada`, `cancelada` |
| `estado_asignacion` | `activa`, `reemplazada`, `cancelada`, `completada` |
| `resultado_conformidad` | `conforme`, `conforme_con_observaciones`, `no_conforme`, `sin_firma` |
| `motivo_reprogramacion` | **Post-MVP.** En el MVP `motivo` es texto libre; si se tipifica, usar `cliente_ausente`, `sin_acceso`, `falta_repuesto`, `clima`, `fuerza_mayor`, `otro` |
| `estado_equipo` | `operativo`, `fuera_de_servicio`, `en_reparacion`, `baja` |

> **Nomenclatura cerrada:** el valor canónico es `critica`, no `urgente`. El esquema (`ot_prioridad`), el OpenAPI y el seed usan `critica`; cualquier texto que diga “urgente” es una etiqueta de UI, no un valor de API.

## 7. Ambigüedades del DER — cerradas

> Cerrado el 2026-12-12 contra `contract/schema.sql`, `contract/openapi.yaml` y
> las decisiones D1–D26. No quedan ambigüedades abiertas del DER para el MVP.

| # | Hallazgo inicial | Decisión final | Dónde queda | Estado |
|---|---|---|---|---|
| 1 | No existe plantilla de checklist (RF-02) | `checklist_plantilla` define la plantilla activa por `tipo_servicio` (`version`, `items` JSONB). Al iniciar trabajo se copia un **snapshot** a `checklist_respuesta` (`item_id`, `etiqueta`, `tipo`, resultado/valor/observación, `completado`). Cambios posteriores de plantilla **no** alteran ejecuciones históricas. Sin editor en el MVP (D10). | `schema.sql` tablas `checklist_plantilla` y `checklist_respuesta`; seed | ✅ Cerrado |
| 2 | No hay tabla de usuarios admin ni credenciales | La identidad vive en **Supabase Auth** (`auth.users`); el perfil de dominio en `public.perfil` (`id` FK, `nombre`, `rol` `admin|tecnico`). No se modelan credenciales ni hashes en el dominio. Login/logout/me por cookie httpOnly. | `schema.sql` `perfil` + RLS; OpenAPI `/auth/login,/logout,/me`; ADR-0002; D5 | ✅ Cerrado |
| 3 | `RECURRENCIA` tiene `frecuencia` e `intervalo_dias` | **Fuera del MVP** (RF-09). No se modela `recurrencia_mantenimiento` en esquema ni contrato. Regla si se retoma: `intervalo_dias` entero > 0 como única fuente; `proxima_fecha` la calcula el backend. | Ausencia deliberada en `schema.sql` y OpenAPI; D10/D20 | ✅ Cerrado — fuera de MVP |
| 4 | `prioridad` y `estado_actual` son `string` | Enums cerrados en BD y contrato: `ot_prioridad` (`baja, media, alta, critica`) y `ot_estado` (8 estados). Un valor fuera del enum falla en API y en BD. | `schema.sql`; OpenAPI `Prioridad`/`OtEstado` | ✅ Cerrado |
| 5 | No hay estado `cancelada` | Existe `cancelada`, con motivo obligatorio y desde todos los estados no terminales **incluido `pendiente_conformidad`**. Cierra asignaciones y ejecución abierta; conserva historial y evidencia. | `schema.sql` enum + `transicion_valida` + matriz 8.4; OpenAPI `cancelar`; D21 | ✅ Cerrado |
| 6 | `EVIDENCIA_FOTO` solo contempla fotos | Delimitado a propósito: el MVP acepta **solo fotos JPEG** como evidencia de archivo. La firma va aparte en `conformidad_cliente.firma_storage_path` (PNG). PDF, audio, video y adjuntos genéricos quedan fuera. | `schema.sql` `evidencia_foto`; ADR-0004; D9/D14 | ✅ Cerrado — límite explícito |
| 7 | `firma_data_o_url` es ambiguo | Nunca se persiste base64 en BD. Transporte: `firma_base64` solo en el request de conformidad. Persistencia: PNG en Storage privado; la BD guarda `firma_storage_path` y metadatos. | `schema.sql` `conformidad_cliente`; OpenAPI `ConformidadRequest.firma_base64` + `Conformidad.firma_url`; ADR-0004 | ✅ Cerrado |
| 8 | Zona horaria de los `timestamp` no definida | Todo timestamp de negocio se persiste en **UTC** (`timestamptz`, ISO-8601 `Z`). La PWA muestra hora local (`America/Bogota` por defecto). El servidor pone `ocurrido_en`, `iniciada_en`, `cerrada_en`, etc. | D15; convención OpenAPI; `schema.sql` | ✅ Cerrado |
| 9 | Multi-técnico sin regla de estado | Una OT puede tener varias asignaciones, pero **un solo dueño de ejecución** (`es_dueno=true`, único parcial por OT activa). Solo el dueño ejecuta eventos de campo; el admin ejecuta los de gestión. | D12; índice `asignacion_un_dueno_por_ot`; guarda evento→rol en el RPC | ✅ Cerrado |
| 10 | `CHECKLIST_RESPUESTA.item_descripcion` está desnormalizado | Desnormalización **intencional** como snapshot. Se guarda `etiqueta`, `tipo`, resultado/valor y observación para que la ejecución sea auditable aunque la plantilla cambie. La identidad estable es `(ejecucion_id, item_id)`. | `schema.sql` `checklist_respuesta`; D10 | ✅ Cerrado |

## 8. Máquina de estados de la OT

### 8.1 Propuesta inicial recibida

```mermaid
stateDiagram-v2
    direction TB

    [*] --> Pendiente : Se crea OT
    Pendiente --> Asignada : se asigna técnico y agenda
    Asignada --> Reprogramada : imprevisto
    Reprogramada --> Asignada : nueva agenda confirmada
    Asignada --> En_camino : técnico inicia viaje
    En_camino --> Reprogramada : imprevisto
    En_camino --> En_ejecucion : técnico llega, inicia trabajo
    En_ejecucion --> Reprogramada : corte/pausa/reprogramación
    En_ejecucion --> Pendiente_de_conformidad : completa trabajo y evidencia
    Pendiente_de_conformidad --> Finalizado : cliente registra conformidad
    Finalizado --> [*]

    Pendiente : Pendiente
    Asignada : Asignada
    Reprogramada : Reprogramada
    En_camino : En camino
    En_ejecucion : En ejecución
    Pendiente_de_conformidad : Pendiente de conformidad
    Finalizado : Finalizado
```

*Figura 2 — Propuesta inicial de estados recibida del equipo.*

**Lo que está bien:** respeta los 7 estados del brief, el flujo principal es correcto y separa ejecución de cierre, que es justo lo que pide RF-07 (la firma respalda la entrega, no la ejecución).

### 8.2 Evaluación: huecos cerrados

Los 8 hallazgos de la propuesta inicial quedaron resueltos contra el esquema y el
contrato. La columna “Dónde” indica el artefacto que manda.

| # | Hueco inicial | Resolución final | Dónde | Estado |
|---|---|---|---|---|
| 1 | No hay `cancelada` | `cancelada` existe con motivo obligatorio. Se permite desde `pendiente`, `asignada`, `reprogramada`, `en_camino`, `en_ejecucion` y **`pendiente_conformidad`**. Cierra asignaciones y ejecución abierta, sin borrar evidencia. | enum + `transicion_valida` + matriz 8.4; D21 | ✅ |
| 2 | `pendiente_conformidad` solo iba a `finalizada` | La conformidad es **dato** (`conforme`, `conforme_con_observaciones`, `no_conforme`, `sin_firma`), no un estado. Salidas: `finalizar` (admin), `cierre_sin_firma` (admin, motivo), `rechazo_conformidad` (admin, retrabajo) y `cancelar` (admin, motivo). | matriz 8.4; OpenAPI; D7/D8/D22 | ✅ |
| 3 | Faltan actores y guardas | La matriz 8.4 declara actor por transición. El RPC valida **evento→rol** (campo = dueño; gestión = admin) y **evento→par de estados**; no basta con ser admin o dueño. | matriz 8.4; `evento_de_campo` + `evento_transicion_valida` + RPC; D23 | ✅ |
| 4 | `asignada` sin técnicos es inválido | `quitar_ultimo_tecnico` → `pendiente`; reasignar/mover agenda se hace con `mover_agenda` (`asignada → asignada`). La escritura de asignaciones vive en el RPC (`asignar`, `confirmar_agenda`, `mover_agenda`), no en un endpoint aparte. | matriz 8.4; `asignar_tecnico(...)`; D23 | ✅ |
| 5 | Reprogramar no dice qué pasa con la evidencia | Se conserva la ejecución y su evidencia; se cierra la asignación y la ejecución abierta, se actualiza la ventana y, al reiniciar trabajo, se crea `numero_ejecucion+1`. Nada se borra. | D6/D12; `reprogramar` en RPC; `iniciar_trabajo` | ✅ |
| 6 | Multi-técnico sin regla | Un solo `es_dueno` por OT activa (índice único parcial). Solo el dueño mueve estados de campo; el admin mueve los de gestión. | D12; índice + guarda de rol | ✅ |
| 7 | `reprogramada` sin semántica | Significa **nueva fecha/ventana**, no “voy tarde”. Exige `ventana_inicio`, `ventana_fin` y `motivo` (texto libre en MVP). `mover_agenda` es el cambio de ventana sin cambio de estado. | matriz 8.4; RPC; D24 | ✅ |
| 8 | Nombres como enum | Códigos estables en `snake_case` (`en_ejecucion`, `finalizada`); etiquetas con acento solo en UI. Se corrige “Finalizado” → `finalizada`. | enum `ot_estado`; OpenAPI | ✅ |

**Huecos adicionales detectados al contrastar el documento con el contrato (también cerrados):**

| # | Hueco | Resolución final | Dónde | Estado |
|---|---|---|---|---|
| A | No existía el evento `finalizar` | Se agrega `finalizar` (solo admin) `pendiente_conformidad → finalizada`. `registrar_conformidad` deja de ser transición y pasa a ser **solo** el `POST` de datos. `cierre_sin_firma` queda como evento explícito para `sin_firma`. | OpenAPI `TransicionRequest`; RPC; D22 | ✅ |
| B | No había forma de asignar/reasignar después de crear la OT | El RPC acepta `asignar`, `confirmar_agenda` y `mover_agenda` con `payload` (`tecnico_id`, ventana). Valida solapamiento y reemplaza la asignación activa. No se agrega un endpoint de escritura separado. | OpenAPI `TransicionPayload`; `asignar_tecnico(...)`; D23 | ✅ |
| C | No se especificaba cómo nacía la ejecución | `iniciar_trabajo` crea `ejecucion_intervencion` + snapshot de `checklist_plantilla` en la misma transacción. `rechazo_conformidad` crea la siguiente ejecución con `numero_ejecucion+1`. | RPC `crear_ejecucion(...)`; `iniciar_trabajo`; D23 | ✅ |
| D | La evidencia mínima no se validaba | Dos puertas: `validar_trabajo_para_conformidad(...)` exige checklist 100 % + ≥1 nota para pasar a `pendiente_conformidad`; `validar_cierre_ejecucion(...)` exige además conformidad para finalizar. **Las fotos son recomendadas, no bloqueantes.** | `schema.sql` funciones; RPC `completar_trabajo`/`finalizar`; D14/D25 | ✅ |
| E | `no_conforme` no tenía salida definida | `rechazo_conformidad` exige `no_conforme` + motivo y abre una nueva ejecución (`en_ejecucion`). Alternativamente, el admin puede `finalizar` con motivo (cierre administrativo) o `reprogramar`/`cancelar`. Nunca queda colgada. | RPC; matriz 8.4; D8 | ✅ |

### 8.3 Propuesta revisada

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
    PendienteConformidad --> Finalizada : cierre sin firma (admin, motivo)
    PendienteConformidad --> Cancelada : cancelar (admin, motivo)
    Reprogramada --> Asignada : nueva agenda confirmada
    Reprogramada --> Cancelada : desiste

    Finalizada --> [*]
    Cancelada --> [*]

    state "Pendiente" as Pendiente
    state "Asignada" as Asignada
    state "Reprogramada" as Reprogramada
    state "En camino" as EnCamino
    state "En ejecución" as EnEjecucion
    state "Pendiente de conformidad" as PendienteConformidad
    state "Finalizada" as Finalizada
    state "Cancelada" as Cancelada
```

*Figura 3 — Máquina de estados revisada, con cancelación, retrabajo y cierre administrativo.*

Cambios respecto de la propuesta inicial:

- Se agrega **`cancelada`** con motivo, desde todos los estados no terminales, incluido `pendiente_conformidad`.
- Se agregan **`asignada → pendiente`** (quitar último técnico) y **`asignada → asignada`** (reasignar/mover agenda).
- Se agrega **`pendiente_conformidad → en_ejecucion`** para rechazo o retrabajo.
- Se separa **registrar conformidad** (dato) de **finalizar** (transición solo admin). El cierre sin firma es un evento explícito con motivo.
- Se explicita que reprogramar **conserva la evidencia** de la ejecución anterior.
- Los resultados de conformidad se guardan como dato, **sin inflar la cantidad de estados**.
- La evidencia mínima tiene **dos puertas**: checklist + nota para `pendiente_conformidad`; conformidad para `finalizada`. Las fotos son recomendadas.

### 8.4 Matriz de transiciones

| # | Transición | Evento | Actor | Guarda | Efecto secundario |
|---|---|---|---|---|---|
| 1 | — → `pendiente` | Crear OT | Admin | Cliente, sede, equipo y tipo válidos | Genera `codigo_ot`; registra historial |
| 2 | `pendiente` → `asignada` | `asignar` | Admin | `tecnico_id` activo + ventana válida; sin solapamiento | Crea `ASIGNACION_OT` con `es_dueno=true`; actualiza ventana de la OT; historial |
| 3 | `asignada` → `asignada` | `mover_agenda` | Admin | Ventana/técnico válidos; sin solapamiento | Reemplaza la asignación activa; historial |
| 4 | `asignada` → `pendiente` | `quitar_ultimo_tecnico` | Admin | Motivo | Desactiva asignaciones activas; historial |
| 5 | `asignada` → `en_camino` | `iniciar_viaje` | **Técnico dueño** | Asignación activa; ventana vigente | Historial con timestamp del servidor |
| 6 | `en_camino` → `en_ejecucion` | `iniciar_trabajo` | **Técnico dueño** | Dueño activo; no hay otra ejecución abierta | Crea `EJECUCION_INTERVENCION` + snapshot de checklist; historial |
| 7 | `en_ejecucion` → `pendiente_conformidad` | `completar_trabajo` | **Técnico dueño** | Checklist 100 % + ≥1 nota; N/A justificado; foto recomendada | Cierra la ejecución (`cerrada_en`); historial |
| 8 | `pendiente_conformidad` → `en_ejecucion` | `rechazo_conformidad` | Admin | Conformidad `no_conforme` + motivo | Conserva evidencia; crea nueva ejecución con snapshot; historial |
| 9 | `pendiente_conformidad` → `finalizada` | `finalizar` | Admin | Conformidad registrada; si es `sin_firma` o `no_conforme`, motivo | Cierra ejecución; actualiza `ultimo_mantenimiento_at`; historial |
| 10 | `pendiente_conformidad` → `finalizada` | `cierre_sin_firma` | Admin | Conformidad `sin_firma` + motivo | Igual que `finalizar`; deja explícito el cierre sin firma |
| 11 | `pendiente / asignada / en_camino / en_ejecucion` → `reprogramada` | `reprogramar` | Admin | Nueva ventana + motivo | Cierra asignación y ejecución abierta; conserva evidencia; actualiza ventana; historial |
| 12 | `reprogramada` → `asignada` | `confirmar_agenda` | Admin | Técnico + ventana válida; sin solapamiento | Crea nueva asignación dueña; historial |
| 13 | `pendiente / asignada / reprogramada / en_camino / en_ejecucion / pendiente_conformidad` → `cancelada` | `cancelar` | Admin | Motivo | Cierra asignaciones y ejecución abierta; conserva evidencia; historial |
| 14 | `finalizada` → (nueva OT) | Retrabajo posterior | Admin | — | Se crea una **nueva OT enlazada**, no se reabre la anterior |

> **La conformidad no es una transición.** `POST /ejecuciones/{id}/conformidad` registra el dato (firma o `sin_firma`) y no cambia `estado_actual`; el admin decide después con `finalizar`, `cierre_sin_firma`, `rechazo_conformidad`, `reprogramar` o `cancelar`.

> **Nota sobre el punto 14:** reabrir una OT finalizada destruye la trazabilidad de “qué se entregó y cuándo”. Para garantía o retrabajo, una nueva OT vinculada a la anterior es más limpio y más fácil de auditar.

### 8.5 Evidencia mínima (cerrada para el MVP)

Hay **dos puertas** distintas; no se deben mezclar:

| Puerta | Exige | No exige |
|---|---|---|
| **Pasar a `pendiente_conformidad`** (`completar_trabajo`) | Checklist al 100 %, admitiendo `N/A` **con justificación** por ítem; al menos **una nota u observación** | Foto, firma |
| **Pasar a `finalizada`** (`finalizar` / `cierre_sin_firma`) | Lo anterior + **conformidad registrada** (firma o `sin_firma`/`no_conforme` con motivo) | Foto |

- **Fotos:** recomendadas y visibles en la UI, pero **no bloqueantes** (D14). `tipo_servicio.requiere_foto` es una recomendación de negocio, no una guarda de cierre en el MVP.
- **Mediciones:** obligatorias solo si el tipo de servicio las define; no bloquean por sí solas.
- **Firma:** no se exige para completar el trabajo; sí para el cierre “conforme”. El cierre sin firma es una decisión administrativa con motivo.
- **N/A:** se guarda como resultado del ítem y exige `observacion` no vacía (validado en BD y en `validar_trabajo_para_conformidad`).

### 8.6 Concurrencia y offline

- Cada transición es un **comando con `estado_esperado`**. Si el estado real ya cambió, el backend responde **409** y el cliente reconcilia (no pisa datos).
- Cada comando lleva **`Idempotency-Key`** para que un reintento no duplique historia ni evidencia. En Supabase se persiste en `public.idempotencia`; un reintento con la misma clave devuelve la OT sin repetir efectos.
- La cola offline puede enviar comandos **fuera de orden**; el backend valida la secuencia y rechaza lo inválido con un motivo legible.
- El cliente muestra el resultado: *guardado local → enviando → sincronizado / requiere atención*.

### 8.7 Códigos canónicos

| Código | Etiqueta UI |
|---|---|
| `pendiente` | Pendiente |
| `asignada` | Asignada |
| `reprogramada` | Reprogramada |
| `en_camino` | En camino |
| `en_ejecucion` | En ejecución |
| `pendiente_conformidad` | Pendiente de conformidad |
| `finalizada` | Finalizada |
| `cancelada` | Cancelada |

## 9. Flujo end-to-end

```mermaid
sequenceDiagram
    autonumber
    participant A as Admin (PWA desktop)
    participant API as Backend
    participant T as Técnico (PWA)
    participant C as Cliente en sitio

    A->>API: Crear OT (cliente, sede, equipo, tipo, prioridad)
    A->>API: Asignar técnico + ventana
    API-->>T: OT asignada
    T->>API: Iniciar viaje (asignada → en_camino)
    T->>API: Iniciar trabajo (en_camino → en_ejecucion)
    T->>T: Checklist + fotos + notas (autosave local)
    T->>API: Completar (→ pendiente_conformidad)
    T->>C: Mostrar resumen y pedir firma
    C-->>T: Firma + aclaración
    T->>API: Registrar conformidad (dato, sin cambiar estado)
    API-->>A: OT pendiente de conformidad
    A->>API: Finalizar OT (admin → finalizada)
    API-->>A: Estado e historial actualizados
```

*Figura 4 — Flujo end-to-end entre administración, backend, técnico y cliente.*

> **Regla de cierre:** “Registrar conformidad” solo persiste el dato; no mueve el estado. La OT permanece en `pendiente_conformidad` hasta que el admin ejecuta `finalizar` (o `cierre_sin_firma`/`rechazo_conformidad`/`cancelar`). `reprogramar` no está disponible desde `pendiente_conformidad` (matriz `evento_transicion_valida` de `contract/schema.sql`).

## 10. Estrategia offline-first (PWA)

```mermaid
sequenceDiagram
    autonumber
    participant T as Técnico
    participant App as PWA (Next.js)
    participant SW as Service Worker
    participant DB as IndexedDB
    participant Q as Outbox
    participant API as /api/v1

    T->>App: Abre OT sin señal
    App->>SW: Request de app shell + datos
    SW-->>App: Cache de assets + lectura local
    App->>DB: Lee OTs y borradores cacheados
    App-->>T: Muestra OT con datos
    T->>App: Completa checklist / agrega foto
    App->>DB: Autosave local
    App-->>T: Guardado en el dispositivo
    App->>Q: Encola comando + Idempotency-Key
    alt Sin conexión
        Q->>Q: Espera / reintento con backoff
    else Con conexión
        Q->>API: Enviar transición / evidencia
        alt 200 OK
            API-->>Q: Confirmación
            Q->>DB: Marca sincronizado
            App-->>T: Sincronizado
        else 409 Conflicto
            API-->>Q: Estado esperado no coincide
            Q->>App: Requiere reconciliación
        end
    end
```

*Figura 5 — Ciclo de guardado local, encolado y sincronización en la PWA.*

Reglas de diseño:

1. **Lectura local primero:** las OTs asignadas y su contexto (cliente, sede, equipo, checklist, historial) se cachean en **IndexedDB** para abrir la PWA sin señal. El **service worker** cachea solo el app shell y assets estáticos, nunca HTML autenticado ni respuestas de API.
2. **Autosave por interacción:** cada ítem de checklist, nota o medición se persiste en IndexedDB al instante; no hay botón “Guardar” que se pueda olvidar.
3. **Outbox** con idempotencia (`Idempotency-Key`), backoff exponencial y reintento manual visible. Los datos de IndexedDB se segmentan por usuario y se limpian al cerrar sesión.
4. **Fotos aparte de la metadata:** se comprimen en canvas (JPEG ≤ ~1280 px/lado), se guardan como Blob en IndexedDB y se suben a Storage; la referencia se confirma solo con el OK del servidor.
5. **Estados visibles:** badges por ítem y por OT (`guardado_local`, `pendiente`, `sincronizando`, `sincronizado`, `error`).
6. **Política de conflicto:** catálogo manda el servidor; ejecución y evidencia son append-only; transiciones se validan contra `estado_esperado`.
7. **Cierre seguro:** si hay evidencia sin sincronizar, avisar antes de cerrar sesión, cerrar la pestaña o finalizar la OT.
8. **Hora del servidor:** nunca usar el reloj del dispositivo como fuente de verdad.
9. **Límite aceptado:** en iOS no hay Background Sync y el storage puede purgarse. La demo de modo avión se hace en **Android Chrome** con la PWA instalada.

## 11. Alcance MVP de la PWA (experiencia técnico)

### 11.1 MoSCoW

| Prioridad | Incluye |
|---|---|
| **Must** | Login y roles; “Mis OTs” con filtros por fecha/estado; detalle de OT con cliente, sede, equipo, tipo, prioridad, ventana e historial; transiciones `en_camino`, `en_ejecucion`, `pendiente_conformidad`; checklist; mediciones; notas; fotos; firma; cache en IndexedDB + autosave + outbox |
| **Should** | Agenda del técnico (día/semana); próximos mantenimientos del equipo; reintento manual de envíos fallidos |
| **Could** | Navegación “ir a la sede” (`geo:`/maps); notificaciones push; borradores compartidos |
| **Won't** | CRUD de catálogos; asignación/reasignación; configuración de recurrencias; reportes y dashboards |

### 11.2 Pantallas

| Pantalla | Contenido mínimo |
|---|---|
| Login | Credenciales, manejo de error, persistencia de sesión por cookie |
| Mis OTs | Lista por día/estado, prioridad visible, indicador de sincronización |
| Detalle de OT | Cliente, sede (dirección + referencia de acceso), equipo, tipo, descripción, ventana, compañeros, último estado |
| Ejecución | Checklist, mediciones, notas, observaciones, fotos |
| Conformidad | Resumen del trabajo, nombre y cargo del firmante, firma, comentario |
| Historial del equipo | Intervenciones anteriores, fechas, técnicos y evidencia |
| Sincronización | Pendientes, errores y reintento |

```mermaid
flowchart LR
    L[Login] --> M[Mis OTs]
    M --> D[Detalle de OT]
    D --> E[Ejecución]
    D --> H[Historial del equipo]
    E --> C[Checklist]
    E --> P[Fotos y evidencia]
    E --> N[Notas y mediciones]
    E --> F[Conformidad y firma]
    F --> S[Sync y cierre]
```

*Figura 6 — Mapa de navegación propuesto para la PWA.*

## 12. Arquitectura Next.js PWA propuesta

```mermaid
flowchart TB
    subgraph pres["Presentación (App Router)"]
        UI["Route groups<br/>/ (auth) (tecnico) (admin)"]
        CC["Client Components<br/>formularios y firma"]
        SC["Server Components<br/>lectura y layout"]
    end
    subgraph estado["Estado y datos de cliente"]
        Q["TanStack Query / SWR"]
        IDB[(IndexedDB)]
        OB[Outbox]
        SW[Service Worker]
    end
    subgraph api["Capa API (/api/v1)"]
        RH[Route Handlers]
        AD{"Adaptador"}
        MK[Mock · seed.json]
        SB[Supabase]
    end
    subgraph back["Backend"]
        AUTH[Supabase Auth]
        PG[(Postgres + RLS)]
        RPC["RPC transicionar_ot"]
        ST[(Storage evidencias)]
    end

    UI --> CC
    UI --> SC
    CC --> Q
    SC --> RH
    Q --> IDB
    Q --> OB
    Q --> RH
    OB --> RH
    SW --> IDB
    RH --> AD
    AD --> MK
    AD --> SB
    SB --> AUTH
    SB --> PG
    SB --> RPC
    SB --> ST
```

*Figura 7 — Arquitectura de la PWA: Next.js, capa `/api/v1` con adaptadores y backend Supabase.*

- **Una sola app Next.js (App Router)** con route groups por rol: `(auth)`, `(tecnico)` y `(admin)`; layouts distintos (mobile-first vs desktop-first) sobre el mismo design system.
- **Server Components** para lectura y layouts; **Client Components** para interacción (checklist, captura de fotos, firma, outbox).
- **Capa API `/api/v1`** con Route Handlers que implementan `contract/openapi.yaml`; la UI nunca habla con Postgres directo. Un adaptador `mock` (seed) y otro `supabase` permiten desarrollar sin backend y cambiar sin tocar pantallas.
- **Auth:** `@supabase/ssr` con `createBrowserClient`/`createServerClient`, sesión en cookies httpOnly y refresh en `middleware.ts`.
- **Estado de servidor:** TanStack Query o SWR para cache, revalidación y estados de carga; estado local de formulario en componentes.
- **Persistencia offline:** IndexedDB (`idb`) para OTs cacheadas, borradores y blobs de fotos; **outbox** para comandos pendientes; **Serwist** para el service worker y precache del app shell.
- **Tipos y contrato:** TypeScript estricto; tipos generados desde el OpenAPI para que la UI y los handlers compartan el mismo contrato.
- **Seguridad:** RLS en Supabase, guardas por rol en middleware y layouts, cookies `httpOnly`/`SameSite=Lax`, sin tokens en `localStorage`.
- **Testing mínimo:** unit de la máquina de estados y del outbox; tests de contrato contra el adaptador mock; E2E del flujo técnico y del cierre admin.

Selección tentativa de librerías (validar versiones con la documentación vigente al iniciar; este documento no fija versiones):

| Necesidad | Candidatos | Criterio |
|---|---|---|
| Framework | Next.js 16 (App Router) | RNF-02 y PWA |
| Lenguaje | TypeScript estricto | Contrato y refactors seguros |
| Estilos | Tailwind CSS | Velocidad y consistencia con los tokens |
| Auth | `@supabase/ssr` | Cookies httpOnly y refresh en middleware |
| Estado de servidor | TanStack Query, SWR | Cache, revalidación y estados |
| Formularios | React Hook Form + Zod | Validación alineada al contrato |
| PWA / offline | Serwist, `idb` | Service worker y almacenamiento local |
| Firma | Canvas API (+ `signature_pad` si hace falta) | Exportar PNG |
| Fechas/i18n | `Intl` / `date-fns` | Formato local y zonas horarias |
| Tests | Vitest, Playwright | Unit/contrato y E2E |
| Calidad | ESLint, Prettier, `tsc --noEmit` | Puertas del DoD |

## 13. Contrato con backend: lo que consume la PWA

> **Resuelto (D4):** el contrato definitivo está versionado en `contract/openapi.yaml`
> (OpenAPI 3.1) y el dataset de demo en `contract/seed.json`. La tabla siguiente se
> conserva como referencia de diseño; si hay discrepancia, manda el OpenAPI.

| Necesidad | Endpoint propuesto | Notas |
|---|---|---|
| Login | `POST /auth/login` | Abre sesión por **cookie httpOnly** y devuelve el perfil con rol |
| Logout | `POST /auth/logout` | Cierra sesión y limpia cookies |
| Sesión actual | `GET /auth/me` | Perfil y rol para guardas de layout |
| Crear OT | `POST /ots` | Alta desde admin; asignación opcional con validación de solapamiento |
| Mis OTs | `GET /me/ots?desde=&hasta=&estado=` | Paginado; incluye resumen y estado de sync |
| Detalle de OT | `GET /ots/{id}` | Cliente, sede, equipo, tipo, asignaciones y última ejecución |
| Transición de estado | `POST /ots/{id}/transiciones` | Body: `evento`, `estado_esperado`, `motivo`, `payload`; 409 si conflicto. El RPC aplica asignación, reprogramación, ejecución y cierre |
| Historial del equipo | `GET /equipos/{id}/historial` | Paginado y ordenado por fecha |
| Autosave de ejecución | `PATCH /ejecuciones/{id}` | Checklist, mediciones, notas y observaciones; 409 si la ejecución ya se cerró |
| Evidencia | `POST /ejecuciones/{id}/evidencias` | Multipart; devuelve URL y metadatos |
| Conformidad | `POST /ejecuciones/{id}/conformidad` | Firmante, cargo, firma, comentario y resultado. **No cambia el estado**; el admin finaliza con `finalizar`/`cierre_sin_firma` |
| Cambios para sync | `GET /sync/cambios?since=` | Stretch (501 en el MVP); no bloquea la demo |

Cabeceras transversales: sesión por cookie, `Idempotency-Key` en comandos y evidencias, e identificación de versión de la PWA.

## 14. Riesgos y decisiones tempranas

| Riesgo | Impacto | Mitigación | Cuándo |
|---|---|---|---|
| Contrato de API no definido | Se codea contra supuestos y se retrabaja | Acordar OpenAPI/contrato y datos seed en semana 1 | Semana 1 |
| Offline mal dimensionado | Consume el tiempo de todo el MVP | Definir nivel de offline (lectura, borradores, cola de fotos) antes de codificar | Semana 1 |
| Auth y roles difusos | Bloquea login y permisos | Acordar emisor de token, roles y refresh | Semana 1 |
| Storage de fotos y firma | Pérdida de evidencia o costos | Definir bucket, límites, URLs firmadas y compresión | Semana 2 |
| Multi-técnico sin regla | Estados inconsistentes | Dueño de ejecución único en MVP | Semana 1 |
| Reloj del dispositivo | Historial con fechas falsas | Timestamps del servidor | Semana 2 |
| Firma y valor legal | Expectativas incorrectas | Acordar alcance: conformidad operativa, no firma digital certificada | Semana 1 |
| Falta de datos seed | Demos rotas | Dataset de demo estable y reproducible | Semana 2 |
| Scope creep de admin en el layout técnico | Menos calidad en campo | Respetar el “Won't” del MVP | Continuo |

## 15. Preguntas abiertas para el equipo

> **Resueltas el 2026-12-10.** Se listan con la decisión aplicada; detalle y
> justificación en `Decisiones-MVP.md`.

| # | Pregunta | Decisión |
|---|---|---|
| 1 | ¿El backend es Supabase o una API propia? ¿Quién publica el contrato? | **Supabase**; contrato OpenAPI versionado en `contract/openapi.yaml` (D1, D4) |
| 2 | ¿El offline es requisito del MVP o stretch? ¿Qué nivel? | **Requisito**: lectura + autosave + cola de comandos. Sin delta sync (D6) |
| 3 | ¿La app es solo para técnicos o también admin? | **Una sola PWA** con rutas por rol: técnico (móvil) y admin (desktop) (D13) |
| 4 | ¿Quién finaliza la OT? | Técnico registra la conformidad (dato); **admin finaliza** con el evento `finalizar` o `cierre_sin_firma` (D7/D22) |
| 5 | ¿Qué roles existen además de admin y técnico? | Solo **admin** y **tecnico** (D5) |
| 6 | ¿Cómo se resuelve la autenticación y el refresh? | Supabase Auth con **cookies httpOnly** vía `@supabase/ssr` y refresh en middleware (D5, D16) |
| 7 | ¿Dónde se almacenan fotos y firmas? ¿Límites? | Bucket privado `evidencias`; JPEG ≤ ~1280 px/lado, firma PNG, URLs firmadas (D9) |
| 8 | ¿Qué pasa si el cliente no está o se niega a firmar? | Resultado `sin_firma`/`no_conforme` + motivo; decide el admin (D8) |
| 9 | ¿Evidencia mínima obligatoria por tipo? | Dos puertas: checklist + ≥1 nota para `pendiente_conformidad`; además conformidad para `finalizada`. Fotos recomendadas, no bloqueantes (D14/D25, §8.5) |
| 10 | ¿Cómo se comporta una OT con varios técnicos? | Un solo **dueño de la ejecución**; el resto solo lectura (D12) |
| 11 | ¿Qué zona horaria usa la operación? | UTC en backend; visualización local (`America/Bogota`) (D15) |
| 12 | ¿Quién provee la plantilla de checklist y con qué formato? | **Seed fijo** en BD por tipo de servicio; sin editor (D10) |

## 16. Plan de 4 semanas (esbozo)

| Semana | Foco | Entregable | Demo |
|---|---|---|---|
| 1 | Entendimiento, contrato, auth, “Mis OTs” | PWA navegable con login y listado real | Login + listado desde `/api/v1` |
| 2 | Detalle de OT, historial y transiciones | Detalle completo y cambios de estado | Técnico inicia viaje y trabajo |
| 3 | Ejecución y conformidad | Checklist, notas, fotos y firma | Intervención completa con evidencia |
| 4 | Offline, pulido, tests y demo | Outbox, estados de error, tests, README | Demo end-to-end en modo avión |

> **Ajuste por un solo dev (2026-12-12):** la Etapa 0 (contrato + esquema + seed + ADRs)
> ya está cerrada. La ejecución se ordena en vertical slices: OpenSpec + scaffold Next.js →
> auth + Login/Mis OTs → detalle/transiciones → ejecución → conformidad → offline PWA →
> Supabase real + admin (crear/asignar/cierre). El catálogo se siembra; no se construye.

**Definition of Done del MVP:**

- Flujo completo de una OT en la **PWA instalada**, con evidencia y conformidad.
- Funciona sin señal (Android Chrome) y sincroniza al recuperar conexión, sin pérdida de datos.
- Permisos por rol aplicados en rutas, layouts y backend (RLS).
- Tests de máquina de estados, outbox y contrato `/api/v1` en verde; `openspec validate mvp-v1 --strict` sin errores.
- README con setup, arquitectura y decisiones.
- Guion de demo reproducible con datos seed.

## 17. Criterio de éxito y guion de demo

1. En la experiencia admin (PWA en desktop), el admin crea (o usa precargada) una OT correctiva de prioridad alta y la asigna a un técnico para hoy.
2. En el celular, el técnico abre la **PWA instalada**, inicia sesión y ve la OT en “Hoy”.
3. Activa **modo avión**: la OT sigue visible con cliente, dirección, referencia de acceso, equipo e historial.
4. Marca **“En camino”** (queda en cola local).
5. Al llegar, marca **“En ejecución”**.
6. Completa el checklist, agrega dos fotos, una nota y una medición.
7. Muestra el resumen al cliente, registra nombre, cargo, observación y **firma en pantalla**.
8. Marca **“Pendiente de conformidad”** (el técnico no finaliza).
9. Recupera la señal: la cola sincroniza y los indicadores pasan a “sincronizado”.
10. En la experiencia admin, el admin ve la OT **pendiente de conformidad**, revisa evidencia y firma, y la **finaliza**.
11. El equipo muestra la intervención en su historial y el estado final actualizado.

Ese recorrido cubre el criterio de éxito del brief y los RF-05, RF-06, RF-07 y RF-08.

## Anexo A — Glosario

| Término | Definición |
|---|---|
| **OT** | Orden de Trabajo: unidad que se planifica, asigna, ejecuta y cierra |
| **Sede / instalación** | Ubicación física del cliente donde se realiza el servicio |
| **Equipo / activo** | Elemento intervenido, con historial propio |
| **Ventana** | Rango horario previsto para la intervención |
| **Ejecución** | Registro real del trabajo realizado en una OT |
| **Evidencia** | Checklist, fotos, mediciones, notas y firma que respaldan la ejecución |
| **Conformidad** | Aceptación del cliente al cierre |
| **Recurrencia** | Configuración de mantenimiento preventivo periódico |
| **Append-only** | Dato que solo se agrega; nunca se sobrescribe ni se borra |

## Anexo B — Fuentes

- `FieldFlow.pdf` — brief del proyecto (No Country).
- `Requerimientos.pdf` — requerimientos funcionales y no funcionales (RF-01 a RF-09, RNF-01 a RNF-06).
- `Diagrama DER.pdf` — modelo de datos propuesto.
- Propuesta de máquina de estados compartida por el equipo (versión inicial analizada en la sección 8).

> **Cómo mantener este documento:** los cambios de alcance, estados o contrato de API se discuten en equipo y se reflejan acá **y en `contract/openapi.yaml`** antes de tocar código. La versión del documento debe acompañar la demo de cada semana.
