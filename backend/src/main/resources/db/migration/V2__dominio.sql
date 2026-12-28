-- =============================================================================
-- FieldFlow — V2: esquema de dominio (backend Java, ADR-0006)
-- Adaptado de contract/schema.sql como REFERENCIA de reglas de negocio.
-- Diferencias deliberadas respecto al schema Supabase:
--   * Identidad = tabla `usuario` (V1__auth.sql), no `perfil` + `auth.users`.
--   * Sin RLS, sin extensiones pgcrypto, sin funciones SQL de transición
--     (la lógica vive en Java: TransicionService).
--   * Enums de dominio = varchar + check (portable a H2 en tests),
--     valores en minúscula igual que `usuario.rol`.
--   * Columnas JSON = varchar con longitud fija (sin jsonb) para que el DDL
--     de Hibernate (tests H2) y este archivo coincidan en validate.
--   * Trigger append-only del historial se conserva (integridad de datos).
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Catálogos
-- ---------------------------------------------------------------------------
create table cliente (
    id          uuid primary key default gen_random_uuid(),
    nombre      varchar(200) not null,
    contacto    varchar(200),
    telefono    varchar(50),
    email       varchar(255),
    creado_en   timestamptz not null default now()
);

create table sede (
    id             uuid primary key default gen_random_uuid(),
    cliente_id     uuid not null references cliente (id) on delete restrict,
    nombre         varchar(200) not null,
    direccion      varchar(300) not null,
    referencia     varchar(500),
    ciudad         varchar(100) not null,
    zona_horaria   varchar(60) not null default 'America/Bogota',
    activa         boolean not null default true,
    creado_en      timestamptz not null default now()
);

create table equipo (
    id                      uuid primary key default gen_random_uuid(),
    sede_id                 uuid not null references sede (id) on delete restrict,
    nombre                  varchar(200) not null,
    marca                   varchar(100),
    modelo                  varchar(100),
    numero_serie            varchar(100),
    criticidad              varchar(20) not null default 'media'
                            check (criticidad in ('baja', 'media', 'alta', 'critica')),
    ultimo_mantenimiento_at timestamptz,
    proximo_mantenimiento_at timestamptz,
    creado_en               timestamptz not null default now()
);

create table tipo_servicio (
    id                    uuid primary key default gen_random_uuid(),
    codigo                varchar(50) not null unique,
    nombre                varchar(200) not null,
    duracion_estimada_min integer not null default 60 check (duracion_estimada_min > 0),
    requiere_foto         boolean not null default true,
    requiere_firma        boolean not null default true,
    activo                boolean not null default true
);

create table checklist_plantilla (
    id                uuid primary key default gen_random_uuid(),
    tipo_servicio_id  uuid not null references tipo_servicio (id) on delete cascade,
    version           integer not null default 1,
    items             varchar(8000) not null,
    -- [{ "id": "item_1", "etiqueta": "...", "tipo": "booleano|texto|numero" }]
    activa            boolean not null default true,
    creada_en         timestamptz not null default now(),
    unique (tipo_servicio_id, version)
);

-- ---------------------------------------------------------------------------
-- 2. Orden de trabajo / asignación
-- ---------------------------------------------------------------------------
create table orden_trabajo (
    id                   uuid primary key default gen_random_uuid(),
    codigo               varchar(30) not null unique,
    cliente_id           uuid not null references cliente (id) on delete restrict,
    sede_id              uuid not null references sede (id) on delete restrict,
    equipo_id            uuid not null references equipo (id) on delete restrict,
    tipo_servicio_id     uuid not null references tipo_servicio (id) on delete restrict,
    prioridad            varchar(20) not null default 'media'
                         check (prioridad in ('baja', 'media', 'alta', 'critica')),
    estado               varchar(30) not null default 'pendiente'
                         check (estado in ('pendiente', 'asignada', 'reprogramada',
                                           'en_camino', 'en_ejecucion',
                                           'pendiente_conformidad', 'finalizada', 'cancelada')),
    descripcion          varchar(2000),
    ventana_inicio       timestamptz not null,
    ventana_fin          timestamptz not null,
    duracion_min         integer not null default 60 check (duracion_min > 0),
    estado_actualizado_en timestamptz not null default now(),
    creado_en            timestamptz not null default now(),
    check (ventana_fin > ventana_inicio)
);

create index ix_orden_trabajo_estado on orden_trabajo (estado);
create index ix_orden_trabajo_ventana on orden_trabajo (ventana_inicio);

create table asignacion_ot (
    id             uuid primary key default gen_random_uuid(),
    ot_id          uuid not null references orden_trabajo (id) on delete cascade,
    tecnico_id     uuid not null references usuario (id) on delete restrict,
    es_dueno       boolean not null default false,
    ventana_inicio timestamptz not null,
    ventana_fin    timestamptz not null,
    asignada_en    timestamptz not null default now(),
    activa         boolean not null default true,
    check (ventana_fin > ventana_inicio)
);

-- Un solo dueño activo por OT (D12).
create unique index asignacion_un_dueno_por_ot
    on asignacion_ot (ot_id) where es_dueno and activa;

create index ix_asignacion_tecnico_ventana on asignacion_ot (tecnico_id, ventana_inicio);

-- ---------------------------------------------------------------------------
-- 3. Historial append-only
-- ---------------------------------------------------------------------------
create table historial_estado_ot (
    id              bigint generated always as identity primary key,
    ot_id           uuid not null references orden_trabajo (id) on delete cascade,
    estado_anterior varchar(30)
                    check (estado_anterior is null or estado_anterior in
                           ('pendiente', 'asignada', 'reprogramada',
                            'en_camino', 'en_ejecucion',
                            'pendiente_conformidad', 'finalizada', 'cancelada')),
    estado_nuevo    varchar(30) not null
                    check (estado_nuevo in
                           ('pendiente', 'asignada', 'reprogramada',
                            'en_camino', 'en_ejecucion',
                            'pendiente_conformidad', 'finalizada', 'cancelada')),
    evento          varchar(50) not null,
    motivo          varchar(1000),
    actor_id        uuid references usuario (id),
    payload         varchar(4000) not null default '{}',
    ocurrido_en     timestamptz not null default now()
);

create index ix_historial_ot_ocurrido on historial_estado_ot (ot_id, ocurrido_en);

create function proteger_historial()
returns trigger
language plpgsql
as $$
begin
    raise exception 'historial_estado_ot es append-only: % no permitido', tg_op
        using errcode = 'P0001';
end;
$$;

create trigger historial_append_only
    before update or delete on historial_estado_ot
    for each row execute function proteger_historial();

-- ---------------------------------------------------------------------------
-- 4. Ejecución, evidencia y conformidad
-- ---------------------------------------------------------------------------
create table ejecucion_intervencion (
    id               uuid primary key default gen_random_uuid(),
    ot_id            uuid not null references orden_trabajo (id) on delete cascade,
    tecnico_id       uuid not null references usuario (id) on delete restrict,
    numero_ejecucion integer not null default 1,
    notas            varchar(4000),
    observaciones    varchar(4000),
    mediciones       varchar(4000) not null default '[]',
    -- [{ "nombre": "...", "valor": "...", "unidad": "..." }]
    iniciada_en      timestamptz not null default now(),
    cerrada_en       timestamptz,
    unique (ot_id, numero_ejecucion)
);

create table checklist_respuesta (
    id             uuid primary key default gen_random_uuid(),
    ejecucion_id   uuid not null references ejecucion_intervencion (id) on delete cascade,
    item_id        varchar(50) not null,
    etiqueta       varchar(300) not null,
    tipo           varchar(20) not null default 'booleano'
                   check (tipo in ('booleano', 'texto', 'numero')),
    resultado      varchar(500),
    valor          numeric,
    observacion    varchar(1000),
    completado     boolean not null default false,
    actualizado_en timestamptz not null default now(),
    unique (ejecucion_id, item_id),
    -- N/A solo es válido con justificación (D14).
    check (
        upper(btrim(coalesce(resultado, ''))) <> 'N/A'
        or (observacion is not null and length(btrim(observacion)) > 0)
    )
);

create table evidencia_foto (
    id              uuid primary key default gen_random_uuid(),
    ejecucion_id    uuid not null references ejecucion_intervencion (id) on delete cascade,
    tipo            varchar(10) not null default 'foto'
                    check (tipo in ('foto', 'firma')),
    storage_path    varchar(500) not null,
    mime_type       varchar(100) not null default 'image/jpeg',
    ancho           integer,
    alto            integer,
    bytes           integer,
    sha256          varchar(64),
    capturada_en    timestamptz,
    subida_en       timestamptz not null default now(),
    idempotency_key varchar(128) unique
);

create table conformidad_cliente (
    id                 uuid primary key default gen_random_uuid(),
    ejecucion_id       uuid not null unique references ejecucion_intervencion (id) on delete cascade,
    firmante_nombre    varchar(200),
    firmante_cargo     varchar(200),
    resultado          varchar(30) not null
                       check (resultado in ('conforme', 'conforme_con_observaciones',
                                            'no_conforme', 'sin_firma')),
    comentario         varchar(2000),
    firma_storage_path varchar(500),
    registrada_en      timestamptz not null default now(),
    registrada_por     uuid references usuario (id),
    -- D8: sin_firma o no_conforme => comentario obligatorio.
    check (
        resultado not in ('sin_firma', 'no_conforme')
        or (comentario is not null and length(btrim(comentario)) > 0)
    ),
    -- Los resultados conformes exigen firma persistida.
    check (
        resultado not in ('conforme', 'conforme_con_observaciones')
        or firma_storage_path is not null
    )
);

-- ---------------------------------------------------------------------------
-- 5. Idempotencia de comandos (D6/D18)
--    La clave la aporta el cliente en `Idempotency-Key`; el endpoint evita
--    colisiones entre recursos.
-- ---------------------------------------------------------------------------
create table idempotencia (
    endpoint   varchar(50) not null,
    clave      varchar(128) not null,
    actor_id   uuid references usuario (id),
    respuesta  varchar(32000),
    creada_en  timestamptz not null default now(),
    primary key (endpoint, clave)
);
