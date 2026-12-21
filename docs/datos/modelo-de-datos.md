# El modelo de datos de FieldFlow, explicado

> **Para quién:** cualquier persona del equipo (frontend, backend Java, IA, producto). No hace falta saber de bases de datos.
> **Fuente de verdad:** `contract/openapi.yaml` 0.2.1. Este documento lo explica; si algo no coincide, manda el contrato.
> **Nombres:** los campos van `en_este_formato`, tal como están en el contrato.

## En pocas palabras

FieldFlow guarda **órdenes de trabajo (OT)**. Cada OT es un servicio para un **cliente**, en una de sus **sedes**, sobre un **equipo** (un ascensor, una bomba, una caldera). El admin la crea y se la **asigna** a un técnico con una ventana horaria. El técnico la atiende en una o más **visitas** (en el contrato, **ejecuciones**). En cada visita completa un **checklist**, escribe **notas**, toma **mediciones** y **fotos**, y registra la **conformidad** del cliente. Cada cambio de estado queda en el **historial**, que nunca se borra.

El criterio de éxito del reto pide que **cualquier OT tenga toda esa información en un solo lugar**. Por eso el trabajo de datos mira, sobre todo, que cada pieza exista y esté completa.

## 1. Las piezas y cómo se conectan

**Cómo leer estos diagramas.** Cada caja es un tipo de dato (una "entidad"). La línea dice cuántos hay de cada lado: `||` es "uno", `o|` es "cero o uno", `|{` es "uno o muchos" y `o{` es "cero o muchos". Por ejemplo, `CLIENTE ||--o{ SEDE` se lee "un cliente tiene cero o muchas sedes, y cada sede es de un solo cliente". Los campos marcados **propuesta B-xx** todavía no existen: están propuestos en la matriz de trazabilidad (§4) y explicados en el §5 de este documento.

En los diagramas las entidades van en mayúsculas (OT, EJECUCION). En el texto usamos los nombres del contrato (`OTResumen`, `Ejecucion`), como en el resto de los documentos; la tabla del §1.5 relaciona unos con otros.

### 1.1 El mapa completo

Primero, todas las piezas sin sus campos. La OT está al centro: lo de arriba dice dónde se trabaja y qué hay que hacer; lo de abajo, quién lo hace y qué pasó en cada visita.

```mermaid
erDiagram
    CLIENTE ||--o{ SEDE : "tiene"
    SEDE ||--o{ EQUIPO : "tiene"
    CLIENTE ||--o{ OT : "pide"
    SEDE ||--o{ OT : "se atiende en"
    EQUIPO ||--o{ OT : "recibe"
    TIPO_SERVICIO ||--o{ OT : "clasifica"
    TIPO_SERVICIO ||--|{ CHECKLIST_ITEM : "su plantilla tiene"
    OT ||--o{ ASIGNACION : "tiene"
    PERFIL ||--o{ ASIGNACION : "recibe"
    OT ||--o{ HISTORIAL_ESTADO : "registra"
    PERFIL |o--o{ HISTORIAL_ESTADO : "es el actor de"
    OT ||--o{ EJECUCION : "una por visita"
    EJECUCION ||--o{ CHECKLIST_RESPUESTA : "contiene"
    EJECUCION ||--o{ MEDICION : "registra"
    EJECUCION ||--o{ EVIDENCIA : "adjunta"
    EJECUCION ||--o| CONFORMIDAD : "termina con"
    OT |o--o{ OT : "seguimiento (B-06)"
```

### 1.2 La OT y sus catálogos

Los catálogos (cliente, sede, equipo y tipo de servicio) se cargan una vez y casi no cambian; la OT apunta a ellos.

```mermaid
erDiagram
    CLIENTE ||--o{ SEDE : "tiene"
    SEDE ||--o{ EQUIPO : "tiene"
    CLIENTE ||--o{ OT : "pide"
    SEDE ||--o{ OT : "se atiende en"
    EQUIPO ||--o{ OT : "recibe"
    TIPO_SERVICIO ||--o{ OT : "clasifica"
    TIPO_SERVICIO ||--|{ CHECKLIST_ITEM : "su plantilla tiene"
    OT |o--o{ OT : "seguimiento (B-06)"

    CLIENTE {
        uuid id PK
        string nombre
        string contacto
        string telefono
    }
    SEDE {
        uuid id PK
        string nombre
        string direccion
        string referencia "como entrar"
        string ciudad
        string zona_horaria
    }
    EQUIPO {
        uuid id PK
        string nombre
        string marca
        string modelo
        string numero_serie
        enum criticidad
        enum estado_operativo "propuesta B-02"
        datetime ultimo_mantenimiento_at "propuesta B-02"
    }
    TIPO_SERVICIO {
        uuid id PK
        string codigo
        string nombre
        int duracion_estimada_min
        bool requiere_foto
        bool requiere_firma
    }
    CHECKLIST_ITEM {
        string id PK
        string etiqueta
        enum tipo
    }
    OT {
        uuid id PK
        string codigo
        enum estado
        enum prioridad
        datetime ventana_inicio "UTC"
        datetime ventana_fin "UTC"
        string descripcion
        int duracion_min
        datetime creado_en "propuesta B-01"
        enum origen "propuesta B-06"
        uuid ot_origen_id "propuesta B-06"
    }
```

- `OTResumen.codigo` es el número que ven las personas (OT-2026-0001). `OTResumen.estado` tiene 8 valores; el §2 explica cómo pasa de uno a otro.
- `ventana_inicio` y `ventana_fin` van en UTC; la pantalla las muestra en la hora de la sede (`zona_horaria`, por ejemplo America/Bogota).
- `TipoServicioRef.codigo` es CORRECTIVO o PREVENTIVO, y el tipo dice si la visita exige foto y firma (`requiere_foto`, `requiere_firma`). `criticidad` (del equipo) y `prioridad` (de la OT) van de baja a crítica.
- La plantilla del checklist depende del tipo de servicio, y cada paso es de tipo booleano, número o texto. En el esquema de referencia (`schema.sql`), al empezar una visita la ejecución copia la plantilla vigente; así, cambiar la plantilla no altera las visitas anteriores.

### 1.3 Quién la atiende y qué le pasó

Una OT puede tener varios técnicos asignados, pero solo uno es el dueño de la ejecución; los demás solo consultan (D12 de `Decisiones-MVP.md`). Cada cambio de estado queda en el historial con su evento, su motivo y su hora, que pone el servidor. La mayoría de los indicadores salen de ahí.

```mermaid
erDiagram
    OT ||--o{ ASIGNACION : "tiene"
    PERFIL ||--o{ ASIGNACION : "recibe"
    OT ||--o{ HISTORIAL_ESTADO : "registra"
    PERFIL |o--o{ HISTORIAL_ESTADO : "es el actor de"

    OT {
        uuid id PK
        string codigo
    }
    PERFIL {
        uuid id PK
        string nombre
        enum rol "admin o tecnico"
        string telefono
    }
    ASIGNACION {
        uuid id PK
        bool es_dueno "uno por OT"
        datetime ventana_inicio
        datetime ventana_fin
    }
    HISTORIAL_ESTADO {
        enum estado_anterior
        enum estado_nuevo
        string evento
        string motivo "texto libre"
        datetime ocurrido_en
        string motivo_codigo "propuesta B-04"
    }
```

### 1.4 Lo que pasa en cada visita

Una OT puede tener varias ejecuciones (visitas): si se reprograma a mitad del trabajo, la evidencia ya tomada se conserva y la próxima visita abre una ejecución nueva (regla 7 de `Decisiones-MVP.md`). Lo mismo pasa si el cliente rechaza el trabajo.

```mermaid
erDiagram
    OT ||--o{ EJECUCION : "una por visita"
    EJECUCION ||--o{ CHECKLIST_RESPUESTA : "contiene"
    EJECUCION ||--o{ MEDICION : "registra"
    EJECUCION ||--o{ EVIDENCIA : "adjunta"
    EJECUCION ||--o| CONFORMIDAD : "termina con"

    OT {
        uuid id PK
        string codigo
    }
    EJECUCION {
        uuid id PK
        int numero_ejecucion
        datetime iniciada_en
        datetime cerrada_en
        string notas
        string observaciones
        enum estado_operativo "propuesta B-02"
    }
    CHECKLIST_RESPUESTA {
        string id
        string resultado
        float valor
        bool completado
    }
    MEDICION {
        string nombre
        string valor
        string unidad
    }
    EVIDENCIA {
        uuid id PK
        string storage_path
        string mime_type
        datetime capturada_en
        datetime subida_en
        enum momento "propuesta B-11"
    }
    CONFORMIDAD {
        uuid id PK
        string firmante_nombre
        enum resultado
        string comentario
        string firma_url
        datetime registrada_en
    }
```

- `Conformidad.resultado` puede ser `conforme`, `conforme_con_observaciones`, `no_conforme` o `sin_firma`. También guarda el cargo del firmante (`firmante_cargo`).
- `ChecklistRespuesta` repite el paso de la plantilla (`ChecklistItem`: `id`, `etiqueta`, `tipo`) y agrega la respuesta. `resultado` es texto (por ejemplo "si" o "1250"); `valor` trae el número cuando el paso es numérico.
- `Medicion.valor` también es texto ("220", con `unidad` "V"). Para calcular con estos datos hay que convertirlos, y conviene fijar los valores válidos (DATOS-07).
- La foto se guarda en un almacenamiento de archivos; la evidencia solo guarda la ruta (`storage_path`).

### 1.5 Cada pieza en palabras

| Pieza (en el contrato) | Qué es | Ejemplo del seed | Dónde se ve en la app |
|---|---|---|---|
| `ClienteRef` | La empresa que pide el servicio | Hotel Aurora | Detalle de la OT (T3, A3) |
| `SedeRef` | Un lugar del cliente, con su dirección y cómo entrar | Torre Norte, Calle 93 #15-20 | Detalle de la OT |
| `EquipoRef` | La máquina que se atiende | Ascensor principal Otis Gen2, serie OT-AS-8891 | Detalle y historial del equipo |
| `TipoServicioRef` | Qué clase de trabajo es y qué exige | Correctivo: 120 min, foto y firma | Detalle; define el checklist |
| `ChecklistItem` | Un paso de la plantilla del checklist | "Medir voltaje de operación" (número) | Ejecución (T4) |
| `OTResumen` / `OTDetalle` | La orden de trabajo: lo que hay que hacer, dónde, cuándo y en qué estado está | OT-2026-0001, asignada, hoy de 09:00 a 11:00 | Mis OTs (T2), lista admin (A2), detalle |
| `Asignacion` | Qué técnico la atiende y en qué ventana | Carlos Méndez, dueño | Detalle; agenda |
| `Perfil` | Una persona que usa la app: admin o técnico | Andrea Ríos, técnica | Inicio de sesión; asignación |
| `HistorialEstado` | Cada cambio de estado, con quién, cuándo y por qué | `iniciar_trabajo` el 10-dic a las 12:15 UTC | Historial de la OT |
| `Ejecucion` | Una visita: checklist, notas, mediciones, fotos y conformidad | Visita 1 de la OT-2026-0009 | Ejecución (T4) |
| `ChecklistRespuesta` | La respuesta del técnico a un paso | "Registrar horómetro": 1250 (OT-2026-0002) | Ejecución (T4), detalle admin |
| `Medicion` | Un valor medido en la visita | Voltaje de salida: 220 V (OT-2026-0002) | Ejecución (T4), detalle admin |
| `Evidencia` | Una foto | (la OT-2026-0009 no tiene) | Ejecución y detalle admin |
| `Conformidad` | Lo que dijo el cliente al final, con o sin firma | Conforme con observaciones, firma de Lucía Pardo | Conformidad (T5), detalle admin |

## 2. La vida de una OT

Cada flecha es un **evento**: un comando que la app manda al servidor. El servidor revisa que el estado sea el esperado (`estado_esperado`); si alguien cambió la OT mientras tanto, responde `409` y la app debe refrescar.

```mermaid
stateDiagram-v2
    direction TB
    [*] --> pendiente : crear la OT
    pendiente --> asignada : asignar
    asignada --> pendiente : quitar_ultimo_tecnico
    asignada --> asignada : mover_agenda
    asignada --> en_camino : iniciar_viaje
    asignada --> reprogramada : reprogramar
    en_camino --> en_ejecucion : iniciar_trabajo
    en_camino --> reprogramada : reprogramar
    en_ejecucion --> pendiente_conformidad : completar_trabajo
    en_ejecucion --> reprogramada : reprogramar
    reprogramada --> asignada : confirmar_agenda
    pendiente_conformidad --> en_ejecucion : rechazo_conformidad
    pendiente_conformidad --> finalizada : finalizar o cierre_sin_firma
    finalizada --> [*]
    cancelada --> [*]
    note right of cancelada
        Se llega con cancelar (con motivo)
        desde cualquier estado abierto.
    end note
```

| Evento | Quién | Qué exige | Qué mide después |
|---|---|---|---|
| `asignar` | Admin | Ventana y técnico; que el técnico no tenga otra OT a esa hora (`agenda_conflicto`) | K2, K7 |
| `iniciar_viaje`, `iniciar_trabajo` | Técnico dueño | Estar asignado; `iniciar_trabajo` abre una ejecución | K3 (puntualidad) |
| `completar_trabajo` | Técnico dueño | Checklist al 100 % y al menos una nota (con B-08, también la foto si el tipo la requiere) | K5 (duración) |
| `reprogramar` | Admin | Nueva ventana y motivo; conserva la evidencia. Sirve antes de salir, cuando el técnico no pudo entrar o a mitad del trabajo (visita fallida) | K7 (motivos) |
| `rechazo_conformidad` | Admin | Conformidad `no_conforme` y motivo; abre otra ejecución | K4 (no fue a la primera) |
| `finalizar`, `cierre_sin_firma` | Admin | Conformidad registrada (`sin_firma` exige motivo) | K1, K4, K8 |
| `cancelar` | Admin | Motivo | Queda fuera de casi todos los indicadores |

## 3. Dónde viven los datos en esta entrega

```mermaid
flowchart TB
    contrato["contract/openapi.yaml<br/>la forma de todos los datos"]
    subgraph hoy["Hoy: demo con datos simulados (mock)"]
        direction LR
        seed["contract/seed.json<br/>datos de la demo"] --> mock["Adaptador mock<br/>estado en memoria"] --> api["/api/v1<br/>Route Handlers de Next.js"] --> pwa["PWA: admin y técnico"]
    end
    subgraph despues["Después: backend Java"]
        direction LR
        java["Backend Java"] --> bd[("Base de datos")]
    end
    subgraph analisis["Análisis de datos (esta entrega)"]
        direction LR
        prueba["seed.json o datos de prueba sintéticos"] --> scripts["Scripts<br/>docs/datos/scripts"] --> salida["Indicadores K1 a K8,<br/>controles y tablero"]
    end
    contrato -. "define" .-> hoy
    contrato -. "define" .-> despues
    hoy -. "API_MODE=remote: la app pasa a usar Java" .-> despues
    hoy -- "los mismos datos se analizan" --> analisis
```

`seed.json` guarda los datos "como en una base" y el mock los convierte a la forma del contrato. Las diferencias que importan:

| En `seed.json` | En la API (`/api/v1`) | Por qué importa |
|---|---|---|
| `fecha` ("hoy" o "ayer"), `hora_inicio`, `hora_fin` en hora local | `ventana_inicio`, `ventana_fin` en UTC | El frontend muestra hora local; los cálculos usan UTC (matriz, §5) |
| `cliente_id`, `sede_id`, `equipo_id` | `cliente`, `sede`, `equipo` con sus datos adentro | La API ya trae todo para la pantalla |
| `ejecuciones` (todas) | `ultima_ejecucion` (solo la última) | Para ver todas las visitas hace falta B-03 |
| `asignaciones` con `activa` | `asignaciones` con el técnico (`Perfil`) | Una asignación inactiva es historia de una reprogramación |
| `checklist[].resultado` = "si" | Igual, texto | Hay que fijar los valores válidos (DATOS-07) |

## 4. Las rutas de la API, pantalla por pantalla

| Método y ruta | Para qué | Pantalla |
|---|---|---|
| `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` | Sesión y rol | T1, A1, todas |
| `GET /me/ots` | Las OTs del técnico | T2 Mis OTs |
| `GET /ots`, `POST /ots` | Lista del admin y alta de OT (con asignación opcional) | A2 |
| `GET /ots/{ot_id}` | Detalle completo (`OTDetalle`) | T3, A3 |
| `POST /ots/{ot_id}/transiciones` | Cambiar de estado (los eventos del §2) | Botones de acción |
| `GET /equipos/{equipo_id}/historial` | Intervenciones del equipo | T3, A3 |
| `GET` y `PATCH /ejecuciones/{ejecucion_id}` | Leer y autoguardar checklist, notas y mediciones | T4 Ejecución |
| `POST /ejecuciones/{ejecucion_id}/evidencias` | Subir una foto | T4 |
| `POST /ejecuciones/{ejecucion_id}/conformidad` | Registrar la conformidad (no cambia el estado) | T5 |
| `GET /sync/cambios`, `POST /sync/cambios/{cambio_id}/reintentar` | Sincronización (extensión, no se usa en la demo) | T6 |

### Ejemplo: el técnico termina el trabajo

```mermaid
sequenceDiagram
    autonumber
    actor T as Técnico
    participant App as PWA
    participant API as /api/v1 (mock o Java)
    T->>App: marca el checklist, escribe la nota
    App->>API: PATCH /ejecuciones/{id} (autoguardado)
    T->>App: toma una foto
    App->>API: POST /ejecuciones/{id}/evidencias
    T->>App: el cliente firma
    App->>API: POST /ejecuciones/{id}/conformidad
    T->>App: toca "Completar trabajo"
    App->>API: POST /ots/{id}/transiciones<br/>evento completar_trabajo, estado_esperado en_ejecucion
    API->>API: revisa estado, rol, checklist al 100 % y al menos una nota
    alt todo en orden
        API-->>App: 200 con la OT en pendiente_conformidad<br/>(el servidor pone la hora en el historial)
    else alguien cambió la OT antes
        API-->>App: 409 estado_conflicto con el estado actual
    else falta evidencia
        API-->>App: error evidencia_incompleta
    end
```

## 5. Los campos que proponemos agregar

Salen de la matriz de trazabilidad (§4). Ninguno existe todavía: entran solo si el equipo los aprueba, por PR al contrato, con su reflejo en `seed.json` y en el mock (DATOS-04).

| Brecha | Campo propuesto | Dónde | Para qué, en palabras | Ejemplo | Estado |
|---|---|---|---|---|---|
| B-01 | `creado_en` | OT | Saber cuándo se pidió el trabajo, no solo cuándo se asignó | `2026-12-08T14:20:00Z` | Esta entrega |
| B-02 | `estado_operativo`, `ultimo_mantenimiento_at` | Equipo (y lo declara el técnico en la ejecución) | Responder la pregunta 8 del brief: ¿cómo quedó el equipo? | `operativo`, `con_observaciones`, `fuera_de_servicio` | Esta entrega |
| B-03 | `ejecuciones[]` | OT (detalle) | Ver todas las visitas, no solo la última | Visita 1 interrumpida, visita 2 completa | Esta entrega |
| B-04 | `motivo_codigo` | Transición | Agrupar los motivos sin leer textos | `falta_repuesto` | Esta entrega |
| B-06 | `origen`, `ot_origen_id` | OT | Saber por qué nació la OT y unir la OT de seguimiento con la original | `seguimiento` → OT-2026-1051 | Esta entrega |
| B-08 | (regla, no campo) | Transición `completar_trabajo` | Exigir la foto cuando el tipo la requiere | — | Esta entrega |
| B-05 | `falla_modo`, `falla_causa`, `componente`, `accion` | Ejecución | Contar fallas y componentes con catálogos cortos | `componente = sello mecanico` | A decidir |
| B-11 | `momento` | Evidencia | Distinguir la foto de antes y la de después | `antes`, `despues` | Opcional |
| B-07, B-09, B-10 | Hora del dispositivo; especialidades y zona; ventana anterior | Varias | Offline real, despacho por especialidad, puntualidad de visitas anteriores | — | Después del MVP |

## 6. Qué significa para cada rol

### Frontend (Next.js)

- **Fechas:** la API manda UTC; la pantalla muestra la hora de la sede (`SedeRef.zona_horaria`, por defecto `America/Bogota`).
- **Estados y enums:** se muestran con etiquetas en español ("En ejecución"), pero se mandan y comparan con el código (`en_ejecucion`).
- **Concurrencia:** cada transición lleva `estado_esperado`; ante un `409`, refrescar la OT sin perder lo que el técnico ya escribió.
- **Propuesta 7:** con el mismo `OTDetalle`, mostrar cada elemento del expediente como completo, pendiente o no aplica (regla en `metricas.md`, K1). No necesita cambios en el contrato.

### Backend (Java)

- **El contrato manda:** mismas rutas, mismos nombres y mismos códigos de error que `openapi.yaml`, para que el frontend pase de `mock` a `remote` sin cambios.
- **Las horas las pone el servidor** (`ocurrido_en`, `registrada_en`, `subida_en`); el cliente nunca las manda.
- **El historial nunca se borra ni se edita**, y cada transición aplica su efecto en la misma operación (asignar, abrir o cerrar la ejecución).
- **Reglas que hay que validar:** las de la tabla del §2. `docs/datos/scripts/controles_integridad.py` revisa estas mismas reglas sobre cualquier archivo de datos; sirve como lista de casos de prueba.

### IA (machine learning o modelos de lenguaje)

- **Lo que hay:** eventos con hora (buenos para medir tiempos y secuencias), checklists, mediciones y fotos por visita, conformidades y texto libre (`descripcion`, `notas`, `motivo`, `comentario`).
- **Cuidado con:** muestras chicas (el seed tiene 3 OTs), texto libre sin estándar (notas como "ok"), mediciones guardadas como texto y datos de prueba **sintéticos** que reflejan los parámetros del generador, no la realidad.
- **Lo que ayudaría:** B-05 (fallas y componentes como catálogo) y B-06 (vínculo entre OTs) convierten el texto en datos que se pueden contar y aprender. El prototipo de memoria técnica (`memoria-tecnica/`) muestra hasta dónde se llega sin ellos.
- **Privacidad:** nombres de técnicos, firmantes y teléfonos son datos personales; cualquier uso fuera de la operación se revisa en DATOS-14.
