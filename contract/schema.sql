-- =============================================================================
-- FieldFlow — Esquema Supabase (Postgres 15+)
-- Alineado a contract/openapi.yaml y a Decisiones-MVP.md (D4, D5, D7, D9-D15).
--
-- Uso: ejecutar en el SQL Editor de un proyecto Supabase NUEVO.
-- El mock NO usa este archivo; replica estas mismas reglas en memoria.
--
-- Principios:
--   * snake_case en API y BD.
--   * Transiciones SOLO por la RPC transicionar_ot() (valida estado_esperado).
--   * Historial append-only (trigger que bloquea UPDATE/DELETE).
--   * Timestamps del servidor en UTC.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 0. Extensiones y helpers
-- ---------------------------------------------------------------------------
create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. Enums
-- ---------------------------------------------------------------------------
create type public.rol_usuario as enum ('admin', 'tecnico');

create type public.ot_estado as enum (
  'pendiente',
  'asignada',
  'reprogramada',
  'en_camino',
  'en_ejecucion',
  'pendiente_conformidad',
  'finalizada',
  'cancelada'
);

create type public.ot_prioridad as enum ('baja', 'media', 'alta', 'critica');

create type public.conformidad_resultado as enum (
  'conforme',
  'conforme_con_observaciones',
  'no_conforme',
  'sin_firma'
);

create type public.sync_estado as enum (
  'guardado_local',
  'enviando',
  'sincronizado',
  'error'
);

create type public.evidencia_tipo as enum ('foto', 'firma');

-- ---------------------------------------------------------------------------
-- 2. Identidad y perfiles
--    auth.users lo gestiona Supabase Auth; aquí solo el perfil de dominio.
-- ---------------------------------------------------------------------------
create table public.perfil (
  id          uuid primary key references auth.users (id) on delete cascade,
  rol         public.rol_usuario not null default 'tecnico',
  nombre      text not null,
  telefono    text,
  activo      boolean not null default true,
  creado_en   timestamptz not null default now()
);

-- Helpers de RLS: leen el perfil del usuario autenticado.
create or replace function public.rol_actual()
returns public.rol_usuario
language sql stable security definer set search_path = public
as $$
  select p.rol from public.perfil p where p.id = auth.uid();
$$;

create or replace function public.es_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select coalesce((select p.rol = 'admin' from public.perfil p where p.id = auth.uid()), false);
$$;

-- ---------------------------------------------------------------------------
-- 3. Catálogos (D10: sembrados; web no los edita en el MVP)
-- ---------------------------------------------------------------------------
create table public.cliente (
  id          uuid primary key default gen_random_uuid(),
  nombre      text not null,
  contacto    text,
  telefono    text,
  email       text,
  creado_en   timestamptz not null default now()
);

create table public.sede (
  id             uuid primary key default gen_random_uuid(),
  cliente_id     uuid not null references public.cliente (id) on delete restrict,
  nombre         text not null,
  direccion      text not null,
  referencia     text,
  ciudad         text not null,
  zona_horaria   text not null default 'America/Bogota',
  activa         boolean not null default true,
  creado_en      timestamptz not null default now()
);

create table public.equipo (
  id             uuid primary key default gen_random_uuid(),
  sede_id        uuid not null references public.sede (id) on delete restrict,
  nombre         text not null,
  marca          text,
  modelo         text,
  numero_serie   text,
  criticidad     public.ot_prioridad not null default 'media',
  -- ultimo_mantenimiento_at lo actualiza el backend al finalizar una OT.
  -- proximo_mantenimiento_at queda reservado para RF-09 (recurrencias, post-MVP).
  ultimo_mantenimiento_at timestamptz,
  proximo_mantenimiento_at timestamptz,
  creado_en      timestamptz not null default now()
);

create table public.tipo_servicio (
  id                        uuid primary key default gen_random_uuid(),
  codigo                    text not null unique,
  nombre                    text not null,
  duracion_estimada_min     integer not null default 60 check (duracion_estimada_min > 0),
  requiere_foto             boolean not null default true,
  requiere_firma            boolean not null default true,
  activo                    boolean not null default true
);

-- Plantilla fija por tipo (D10). Los ítems son un arreglo JSON versionado.
create table public.checklist_plantilla (
  id                uuid primary key default gen_random_uuid(),
  tipo_servicio_id  uuid not null references public.tipo_servicio (id) on delete cascade,
  version           integer not null default 1,
  items             jsonb not null, -- [{ "id": "item_1", "etiqueta": "...", "tipo": "booleano|texto|numero" }]
  activa            boolean not null default true,
  creada_en         timestamptz not null default now(),
  unique (tipo_servicio_id, version)
);

-- ---------------------------------------------------------------------------
-- 4. Orden de trabajo / asignación
-- ---------------------------------------------------------------------------
create table public.orden_trabajo (
  id                  uuid primary key default gen_random_uuid(),
  codigo              text not null unique,             -- ej. OT-2026-0001
  cliente_id          uuid not null references public.cliente (id) on delete restrict,
  sede_id             uuid not null references public.sede (id) on delete restrict,
  equipo_id           uuid not null references public.equipo (id) on delete restrict,
  tipo_servicio_id    uuid not null references public.tipo_servicio (id) on delete restrict,
  prioridad           public.ot_prioridad not null default 'media',
  estado              public.ot_estado not null default 'pendiente',
  descripcion         text,
  ventana_inicio      timestamptz not null,
  ventana_fin         timestamptz not null,
  duracion_min        integer not null default 60 check (duracion_min > 0),
  estado_actualizado_en timestamptz not null default now(),
  creado_en           timestamptz not null default now(),
  check (ventana_fin > ventana_inicio)
);

create index on public.orden_trabajo (estado);
create index on public.orden_trabajo (ventana_inicio);

create table public.asignacion_ot (
  id              uuid primary key default gen_random_uuid(),
  ot_id           uuid not null references public.orden_trabajo (id) on delete cascade,
  tecnico_id      uuid not null references public.perfil (id) on delete restrict,
  es_dueno        boolean not null default false,   -- D12: un solo dueño de la ejecución
  ventana_inicio  timestamptz not null,
  ventana_fin     timestamptz not null,
  asignada_en     timestamptz not null default now(),
  activa          boolean not null default true,
  check (ventana_fin > ventana_inicio)
);

create unique index asignacion_un_dueno_por_ot
  on public.asignacion_ot (ot_id) where es_dueno and activa;

create index on public.asignacion_ot (tecnico_id, ventana_inicio);

-- D11: solapamiento básico por técnico (sin optimización de rutas).
create or replace function public.agenda_tiene_conflicto(
  p_tecnico_id uuid,
  p_ventana_inicio timestamptz,
  p_ventana_fin timestamptz,
  p_excluir_ot uuid default null
)
returns boolean
language sql stable
as $$
  select exists (
    select 1
    from public.asignacion_ot a
    where a.tecnico_id = p_tecnico_id
      and a.activa
      and (p_excluir_ot is null or a.ot_id <> p_excluir_ot)
      and tstzrange(a.ventana_inicio, a.ventana_fin, '[)')
          && tstzrange(p_ventana_inicio, p_ventana_fin, '[)')
  );
$$;

-- ---------------------------------------------------------------------------
-- 5. Historial append-only (D: toda transición hacia atrás exige motivo)
-- ---------------------------------------------------------------------------
create table public.historial_estado_ot (
  id               bigint generated always as identity primary key,
  ot_id            uuid not null references public.orden_trabajo (id) on delete cascade,
  estado_anterior  public.ot_estado,
  estado_nuevo     public.ot_estado not null,
  evento           text not null,
  motivo           text,
  actor_id         uuid references public.perfil (id),
  payload          jsonb not null default '{}'::jsonb,
  ocurrido_en      timestamptz not null default now()
);

create index on public.historial_estado_ot (ot_id, ocurrido_en);

create or replace function public.proteger_historial()
returns trigger
language plpgsql
as $$
begin
  raise exception 'historial_estado_ot es append-only: % no permitido', tg_op
    using errcode = 'P0001';
end;
$$;

create trigger historial_append_only
  before update or delete on public.historial_estado_ot
  for each row execute function public.proteger_historial();

-- ---------------------------------------------------------------------------
-- 6. Ejecución, evidencia y conformidad
-- ---------------------------------------------------------------------------
create table public.ejecucion_intervencion (
  id               uuid primary key default gen_random_uuid(),
  ot_id            uuid not null references public.orden_trabajo (id) on delete cascade,
  tecnico_id       uuid not null references public.perfil (id) on delete restrict,
  numero_ejecucion integer not null default 1,   -- se incrementa al reprogramar/retrabajar
  notas            text,
  observaciones    text,
  mediciones       jsonb not null default '[]'::jsonb, -- [{ "nombre": "...", "valor": "...", "unidad": "..." }]
  iniciada_en      timestamptz not null default now(),
  cerrada_en       timestamptz,
  unique (ot_id, numero_ejecucion)
);

create table public.checklist_respuesta (
  id             uuid primary key default gen_random_uuid(),
  ejecucion_id   uuid not null references public.ejecucion_intervencion (id) on delete cascade,
  item_id        text not null,
  etiqueta       text not null,
  tipo           text not null default 'booleano',   -- booleano | texto | numero
  resultado      text,
  valor          numeric,
  observacion    text,
  completado     boolean not null default false,
  actualizado_en timestamptz not null default now(),
  unique (ejecucion_id, item_id),
  -- N/A solo es válido con justificación (D14 / §8.5).
  check (
    upper(btrim(coalesce(resultado, ''))) <> 'N/A'
    or (observacion is not null and length(btrim(observacion)) > 0)
  )
);

create table public.evidencia_foto (
  id             uuid primary key default gen_random_uuid(),
  ejecucion_id   uuid not null references public.ejecucion_intervencion (id) on delete cascade,
  tipo           public.evidencia_tipo not null default 'foto',
  storage_path   text not null,          -- bucket privado 'evidencias'
  mime_type      text not null default 'image/jpeg',
  ancho          integer,
  alto           integer,
  bytes          integer,
  sha256         text,
  capturada_en   timestamptz,
  subida_en      timestamptz not null default now(),
  idempotency_key text unique           -- D6: evita duplicados al reintentar
);

create table public.conformidad_cliente (
  id               uuid primary key default gen_random_uuid(),
  ejecucion_id     uuid not null unique references public.ejecucion_intervencion (id) on delete cascade,
  firmante_nombre  text,
  firmante_cargo   text,
  resultado        public.conformidad_resultado not null,
  comentario       text,
  firma_storage_path text,             -- PNG en bucket 'evidencias'
  registrada_en    timestamptz not null default now(),
  registrada_por   uuid references public.perfil (id),
  -- D8: sin_firma o no_conforme => comentario/motivo obligatorio.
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

-- Idempotencia de comandos (D6/D18). La clave la aporta el cliente en
-- `Idempotency-Key`; el prefijo de endpoint evita colisiones entre recursos.
create table public.idempotencia (
  endpoint    text not null,
  clave       text not null,
  actor_id    uuid references public.perfil (id),
  respuesta   jsonb,
  creada_en   timestamptz not null default now(),
  primary key (endpoint, clave)
);

alter table public.idempotencia enable row level security;

-- ---------------------------------------------------------------------------
-- 7. Transiciones de estado — única vía de escritura de `estado`
-- ---------------------------------------------------------------------------
create or replace function public.transicion_valida(p_desde public.ot_estado, p_hacia public.ot_estado)
returns boolean
language sql immutable
as $$
  select (p_desde, p_hacia) in (
    ('pendiente','asignada'), ('pendiente','reprogramada'), ('pendiente','cancelada'),
    ('asignada','pendiente'), ('asignada','asignada'), ('asignada','reprogramada'),
    ('asignada','en_camino'), ('asignada','cancelada'),
    ('en_camino','en_ejecucion'), ('en_camino','reprogramada'), ('en_camino','cancelada'),
    ('en_ejecucion','reprogramada'), ('en_ejecucion','pendiente_conformidad'), ('en_ejecucion','cancelada'),
    ('pendiente_conformidad','en_ejecucion'), ('pendiente_conformidad','finalizada'),
    ('pendiente_conformidad','cancelada'),
    ('reprogramada','asignada'), ('reprogramada','cancelada')
  );
$$;

-- Cada evento tiene un único par (desde, hacia) permitido. Esto evita que un
-- admin use, por ejemplo, `finalizar` para saltar a un estado arbitrario.
create or replace function public.evento_transicion_valida(
  p_evento text,
  p_desde public.ot_estado,
  p_hacia public.ot_estado
)
returns boolean
language sql immutable
as $$
  select (p_evento, p_desde, p_hacia) in (
    ('asignar','pendiente','asignada'),
    ('confirmar_agenda','reprogramada','asignada'),
    ('mover_agenda','asignada','asignada'),
    ('quitar_ultimo_tecnico','asignada','pendiente'),
    ('iniciar_viaje','asignada','en_camino'),
    ('iniciar_trabajo','en_camino','en_ejecucion'),
    ('completar_trabajo','en_ejecucion','pendiente_conformidad'),
    ('rechazo_conformidad','pendiente_conformidad','en_ejecucion'),
    ('finalizar','pendiente_conformidad','finalizada'),
    ('cierre_sin_firma','pendiente_conformidad','finalizada'),
    ('reprogramar','pendiente','reprogramada'),
    ('reprogramar','asignada','reprogramada'),
    ('reprogramar','en_camino','reprogramada'),
    ('reprogramar','en_ejecucion','reprogramada'),
    ('cancelar','pendiente','cancelada'),
    ('cancelar','asignada','cancelada'),
    ('cancelar','reprogramada','cancelada'),
    ('cancelar','en_camino','cancelada'),
    ('cancelar','en_ejecucion','cancelada'),
    ('cancelar','pendiente_conformidad','cancelada')
  );
$$;

-- Eventos que exigen motivo (transiciones "hacia atrás" o excepcionales).
-- `finalizar` se valida aparte según el resultado de la conformidad.
create or replace function public.evento_exige_motivo(p_evento text)
returns boolean
language sql immutable
as $$
  select p_evento in (
    'quitar_ultimo_tecnico', 'reprogramar', 'cancelar',
    'rechazo_conformidad', 'cierre_sin_firma'
  );
$$;

-- Eventos que ejecuta el técnico dueño de la OT. El resto son de gestión
-- (admin). Las guardas se aplican dentro de transicionar_ot().
create or replace function public.evento_de_campo(p_evento text)
returns boolean
language sql immutable
as $$
  select p_evento in ('iniciar_viaje', 'iniciar_trabajo', 'completar_trabajo');
$$;

-- Crea una ejecución nueva y congela la plantilla de checklist activa.
-- Se usa al iniciar trabajo y al reintentar tras un rechazo de conformidad.
create or replace function public.crear_ejecucion(
  p_ot_id uuid,
  p_tecnico_id uuid
)
returns uuid
language plpgsql
security definer set search_path = public
as $$
declare
  v_numero integer;
  v_ejecucion_id uuid;
  v_tipo_servicio_id uuid;
  v_items jsonb;
begin
  if p_tecnico_id is null then
    raise exception 'la ejecución requiere un técnico' using errcode = 'P0001';
  end if;

  select o.tipo_servicio_id into v_tipo_servicio_id
    from public.orden_trabajo o
   where o.id = p_ot_id;
  if v_tipo_servicio_id is null then
    raise exception 'OT % no existe', p_ot_id using errcode = 'P0002';
  end if;

  select cp.items into v_items
    from public.checklist_plantilla cp
   where cp.tipo_servicio_id = v_tipo_servicio_id
     and cp.activa
   order by cp.version desc
   limit 1;
  if v_items is null then
    raise exception 'no hay plantilla de checklist activa para el tipo de servicio'
      using errcode = 'P0001';
  end if;

  select coalesce(max(e.numero_ejecucion), 0) + 1 into v_numero
    from public.ejecucion_intervencion e
   where e.ot_id = p_ot_id;

  insert into public.ejecucion_intervencion
    (ot_id, tecnico_id, numero_ejecucion, iniciada_en)
  values
    (p_ot_id, p_tecnico_id, v_numero, now())
  returning id into v_ejecucion_id;

  insert into public.checklist_respuesta
    (ejecucion_id, item_id, etiqueta, tipo)
  select
    v_ejecucion_id,
    item ->> 'id',
    item ->> 'etiqueta',
    coalesce(item ->> 'tipo', 'booleano')
  from jsonb_array_elements(v_items) as item;

  return v_ejecucion_id;
end;
$$;

-- Crea/reemplaza la asignación activa y valida solapamiento (D11).
-- La usa el RPC para `asignar`, `confirmar_agenda` y `mover_agenda`.
create or replace function public.asignar_tecnico(
  p_ot_id uuid,
  p_tecnico_id uuid,
  p_ventana_inicio timestamptz,
  p_ventana_fin timestamptz
)
returns void
language plpgsql
security definer set search_path = public
as $$
begin
  if p_tecnico_id is null or p_ventana_inicio is null or p_ventana_fin is null then
    raise exception 'asignación incompleta: se requieren tecnico_id, ventana_inicio y ventana_fin'
      using errcode = 'P0001';
  end if;
  if p_ventana_fin <= p_ventana_inicio then
    raise exception 'ventana inválida: fin debe ser mayor que inicio' using errcode = 'P0001';
  end if;
  if not exists (
    select 1 from public.perfil p
    where p.id = p_tecnico_id and p.activo and p.rol = 'tecnico'
  ) then
    raise exception 'técnico inexistente, inactivo o sin rol tecnico' using errcode = 'P0001';
  end if;
  if public.agenda_tiene_conflicto(p_tecnico_id, p_ventana_inicio, p_ventana_fin, p_ot_id) then
    raise exception 'el técnico ya tiene una OT en esa ventana' using errcode = 'P0409';
  end if;

  update public.asignacion_ot
     set activa = false
   where ot_id = p_ot_id and activa;

  insert into public.asignacion_ot
    (ot_id, tecnico_id, es_dueno, ventana_inicio, ventana_fin)
  values
    (p_ot_id, p_tecnico_id, true, p_ventana_inicio, p_ventana_fin);

  update public.orden_trabajo
     set ventana_inicio = p_ventana_inicio,
         ventana_fin = p_ventana_fin
   where id = p_ot_id;
end;
$$;

-- Helpers internos: solo los invoca transicionar_ot (security definer).
revoke all on function public.crear_ejecucion(uuid, uuid) from public;
revoke all on function public.asignar_tecnico(uuid, uuid, timestamptz, timestamptz) from public;

create or replace function public.transicionar_ot(
  p_ot_id uuid,
  p_evento text,
  p_estado_esperado public.ot_estado,
  p_estado_nuevo public.ot_estado,
  p_motivo text default null,
  p_payload jsonb default '{}'::jsonb,
  p_idempotency_key text default null
)
returns public.orden_trabajo
language plpgsql
security definer set search_path = public
as $$
declare
  v_ot public.orden_trabajo;
  v_estado_anterior public.ot_estado;
  v_es_admin boolean;
  v_es_dueno boolean;
  v_payload jsonb;
  v_respuesta jsonb;
  v_tecnico_id uuid;
  v_tecnico_dueno uuid;
  v_ventana_inicio timestamptz;
  v_ventana_fin timestamptz;
  v_ejecucion_id uuid;
  v_resultado public.conformidad_resultado;
begin
  v_payload := coalesce(p_payload, '{}'::jsonb);

  -- Serializa reintentos concurrentes con la misma clave: el segundo espera
  -- al primero y luego lee la respuesta persistida en vez de repetir efectos.
  if p_idempotency_key is not null then
    perform pg_advisory_xact_lock(
      hashtextextended('fieldflow:transiciones:' || p_idempotency_key, 0)
    );
  end if;

  -- Idempotencia: un reintento del mismo comando devuelve la OT sin repetir
  -- efectos secundarios ni historial. La clave es por endpoint y actor.
  if p_idempotency_key is not null then
    select i.respuesta into v_respuesta
      from public.idempotencia i
     where i.endpoint = 'transiciones'
       and i.clave = p_idempotency_key
       and (i.actor_id is null or i.actor_id = auth.uid());
    if found then
      if (v_respuesta ->> 'id')::uuid <> p_ot_id then
        raise exception 'Idempotency-Key reutilizada con otra OT' using errcode = 'P0409';
      end if;
      select * into v_ot from public.orden_trabajo where id = p_ot_id;
      return v_ot;
    end if;
  end if;

  -- Bloqueo de fila: serializa transiciones concurrentes.
  select * into v_ot from public.orden_trabajo where id = p_ot_id for update;
  if not found then
    raise exception 'OT % no existe', p_ot_id using errcode = 'P0002';
  end if;

  if v_ot.estado <> p_estado_esperado then
    raise exception 'estado_esperado=% no coincide con estado actual=%',
      p_estado_esperado, v_ot.estado using errcode = 'P0409';
  end if;

  if not public.transicion_valida(v_ot.estado, p_estado_nuevo) then
    raise exception 'transición no permitida: % -> %', v_ot.estado, p_estado_nuevo
      using errcode = 'P0001';
  end if;

  if not public.evento_transicion_valida(p_evento, v_ot.estado, p_estado_nuevo) then
    raise exception 'el evento % no corresponde a la transición % -> %',
      p_evento, v_ot.estado, p_estado_nuevo using errcode = 'P0001';
  end if;

  if public.evento_exige_motivo(p_evento)
     and (p_motivo is null or length(btrim(p_motivo)) = 0) then
    raise exception 'el evento % exige motivo', p_evento using errcode = 'P0001';
  end if;

  v_es_admin := public.es_admin();
  v_es_dueno := exists (
    select 1 from public.asignacion_ot a
    where a.ot_id = p_ot_id and a.tecnico_id = auth.uid() and a.es_dueno and a.activa
  );

  -- Guarda evento -> rol. Los eventos de campo son del técnico dueño; los de
  -- gestión son del admin. auth.uid() nulo (service role/migraciones) se usa
  -- para seed y pruebas y no representa a un usuario final.
  if auth.uid() is not null then
    if public.evento_de_campo(p_evento) then
      if not v_es_dueno then
        raise exception 'el usuario no es dueño de la ejecución de esta OT'
          using errcode = 'P0403';
      end if;
    else
      if not v_es_admin then
        raise exception 'el evento % requiere rol admin', p_evento
          using errcode = 'P0403';
      end if;
    end if;
  end if;

  v_estado_anterior := v_ot.estado;

  -- Efectos secundarios por evento (atómicos con el cambio de estado).
  if p_evento in ('asignar', 'confirmar_agenda', 'mover_agenda') then
    v_tecnico_id := nullif(v_payload ->> 'tecnico_id', '')::uuid;
    v_ventana_inicio := nullif(v_payload ->> 'ventana_inicio', '')::timestamptz;
    v_ventana_fin := nullif(v_payload ->> 'ventana_fin', '')::timestamptz;

    if p_evento = 'mover_agenda' then
      select a.tecnico_id, a.ventana_inicio, a.ventana_fin
        into v_tecnico_id, v_ventana_inicio, v_ventana_fin
        from public.asignacion_ot a
       where a.ot_id = p_ot_id and a.es_dueno and a.activa;
      v_tecnico_id := coalesce(nullif(v_payload ->> 'tecnico_id', '')::uuid, v_tecnico_id);
      v_ventana_inicio := coalesce(nullif(v_payload ->> 'ventana_inicio', '')::timestamptz, v_ventana_inicio);
      v_ventana_fin := coalesce(nullif(v_payload ->> 'ventana_fin', '')::timestamptz, v_ventana_fin);
    elsif p_evento = 'confirmar_agenda' then
      v_ventana_inicio := coalesce(v_ventana_inicio, v_ot.ventana_inicio);
      v_ventana_fin := coalesce(v_ventana_fin, v_ot.ventana_fin);
    end if;

    perform public.asignar_tecnico(p_ot_id, v_tecnico_id, v_ventana_inicio, v_ventana_fin);

  elsif p_evento = 'quitar_ultimo_tecnico' then
    update public.asignacion_ot set activa = false where ot_id = p_ot_id and activa;

  elsif p_evento = 'iniciar_trabajo' then
    select a.tecnico_id into v_tecnico_dueno
      from public.asignacion_ot a
     where a.ot_id = p_ot_id and a.es_dueno and a.activa;
    if v_tecnico_dueno is null then
      raise exception 'no hay técnico dueño activo para iniciar trabajo' using errcode = 'P0001';
    end if;
    if exists (
      select 1 from public.ejecucion_intervencion e
      where e.ot_id = p_ot_id and e.cerrada_en is null
    ) then
      raise exception 'ya existe una ejecución abierta para la OT' using errcode = 'P0001';
    end if;
    v_ejecucion_id := public.crear_ejecucion(p_ot_id, v_tecnico_dueno);

  elsif p_evento = 'completar_trabajo' then
    select e.id into v_ejecucion_id
      from public.ejecucion_intervencion e
     where e.ot_id = p_ot_id and e.cerrada_en is null
     order by e.numero_ejecucion desc
     limit 1;
    if v_ejecucion_id is null then
      raise exception 'no hay ejecución abierta para completar' using errcode = 'P0001';
    end if;
    perform public.validar_trabajo_para_conformidad(v_ejecucion_id);
    update public.ejecucion_intervencion
       set cerrada_en = now()
     where id = v_ejecucion_id;

  elsif p_evento = 'rechazo_conformidad' then
    select c.resultado into v_resultado
      from public.conformidad_cliente c
      join public.ejecucion_intervencion e on e.id = c.ejecucion_id
     where e.ot_id = p_ot_id
     order by e.numero_ejecucion desc
     limit 1;
    if v_resultado is distinct from 'no_conforme' then
      raise exception 'el rechazo requiere una conformidad no_conforme' using errcode = 'P0001';
    end if;
    select a.tecnico_id into v_tecnico_dueno
      from public.asignacion_ot a
     where a.ot_id = p_ot_id and a.es_dueno and a.activa;
    if v_tecnico_dueno is null then
      select e.tecnico_id into v_tecnico_dueno
        from public.ejecucion_intervencion e
       where e.ot_id = p_ot_id
       order by e.numero_ejecucion desc
       limit 1;
    end if;
    v_ejecucion_id := public.crear_ejecucion(p_ot_id, v_tecnico_dueno);

  elsif p_evento = 'reprogramar' then
    v_ventana_inicio := nullif(v_payload ->> 'ventana_inicio', '')::timestamptz;
    v_ventana_fin := nullif(v_payload ->> 'ventana_fin', '')::timestamptz;
    if v_ventana_inicio is null or v_ventana_fin is null then
      raise exception 'reprogramar exige ventana_inicio y ventana_fin' using errcode = 'P0001';
    end if;
    if v_ventana_fin <= v_ventana_inicio then
      raise exception 'ventana inválida: fin debe ser mayor que inicio' using errcode = 'P0001';
    end if;
    update public.asignacion_ot set activa = false where ot_id = p_ot_id and activa;
    update public.ejecucion_intervencion
       set cerrada_en = coalesce(cerrada_en, now())
     where ot_id = p_ot_id and cerrada_en is null;
    update public.orden_trabajo
       set ventana_inicio = v_ventana_inicio,
           ventana_fin = v_ventana_fin
     where id = p_ot_id;

  elsif p_evento = 'cancelar' then
    update public.asignacion_ot set activa = false where ot_id = p_ot_id and activa;
    update public.ejecucion_intervencion
       set cerrada_en = coalesce(cerrada_en, now())
     where ot_id = p_ot_id and cerrada_en is null;

  elsif p_evento in ('finalizar', 'cierre_sin_firma') then
    select e.id into v_ejecucion_id
      from public.ejecucion_intervencion e
     where e.ot_id = p_ot_id
     order by e.numero_ejecucion desc
     limit 1;
    if v_ejecucion_id is null then
      raise exception 'no hay ejecución para finalizar' using errcode = 'P0001';
    end if;
    perform public.validar_cierre_ejecucion(v_ejecucion_id);
    select c.resultado into v_resultado
      from public.conformidad_cliente c
     where c.ejecucion_id = v_ejecucion_id;
    if p_evento = 'cierre_sin_firma' and v_resultado <> 'sin_firma' then
      raise exception 'cierre_sin_firma requiere conformidad sin_firma' using errcode = 'P0001';
    end if;
    if p_evento = 'finalizar'
       and v_resultado in ('sin_firma', 'no_conforme')
       and (p_motivo is null or length(btrim(p_motivo)) = 0) then
      raise exception 'finalizar con conformidad % exige motivo', v_resultado using errcode = 'P0001';
    end if;
    update public.ejecucion_intervencion
       set cerrada_en = coalesce(cerrada_en, now())
     where id = v_ejecucion_id;
    -- RF-09 (próximo mantenimiento) está fuera del MVP: solo se actualiza la
    -- última fecha; `proximo_mantenimiento_at` queda para recurrencias.
    update public.equipo
       set ultimo_mantenimiento_at = now()
     where id = v_ot.equipo_id;
  end if;

  update public.orden_trabajo
     set estado = p_estado_nuevo,
         estado_actualizado_en = now()
   where id = p_ot_id
  returning * into v_ot;

  insert into public.historial_estado_ot
    (ot_id, estado_anterior, estado_nuevo, evento, motivo, actor_id, payload)
  values
    (p_ot_id, v_estado_anterior, p_estado_nuevo, p_evento, p_motivo, auth.uid(),
     v_payload || jsonb_build_object('ejecucion_id', v_ejecucion_id));

  if p_idempotency_key is not null then
    insert into public.idempotencia (endpoint, clave, actor_id, respuesta)
    values ('transiciones', p_idempotency_key, auth.uid(), to_jsonb(v_ot))
    on conflict (endpoint, clave) do nothing;
  end if;

  return v_ot;
end;
$$;

revoke all on function public.transicionar_ot(uuid, text, public.ot_estado, public.ot_estado, text, jsonb, text) from public;
grant execute on function public.transicionar_ot(uuid, text, public.ot_estado, public.ot_estado, text, jsonb, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 8. Guardas de evidencia (D14) — dos puertas distintas
--    * para pasar a `pendiente_conformidad`: checklist + nota
--    * para finalizar: lo anterior + conformidad registrada
--    Las fotos son recomendadas, no bloqueantes.
-- ---------------------------------------------------------------------------
create or replace function public.validar_trabajo_para_conformidad(p_ejecucion_id uuid)
returns void
language plpgsql
as $$
declare
  v_items_total integer;
  v_items_ok integer;
  v_na_sin_justificar integer;
  v_tiene_nota boolean;
begin
  select
    count(*),
    count(*) filter (where completado),
    count(*) filter (
      where upper(btrim(coalesce(resultado, ''))) = 'N/A'
        and (observacion is null or length(btrim(observacion)) = 0)
    )
    into v_items_total, v_items_ok, v_na_sin_justificar
    from public.checklist_respuesta
   where ejecucion_id = p_ejecucion_id;

  if v_items_total = 0 then
    raise exception 'la ejecución no tiene checklist' using errcode = 'P0001';
  end if;
  if v_items_ok <> v_items_total then
    raise exception 'checklist incompleto: % de % ítems', v_items_ok, v_items_total
      using errcode = 'P0001';
  end if;
  if v_na_sin_justificar > 0 then
    raise exception 'hay % ítem(s) N/A sin justificación', v_na_sin_justificar
      using errcode = 'P0001';
  end if;

  select (e.notas is not null and length(btrim(e.notas)) > 0)
      or (e.observaciones is not null and length(btrim(e.observaciones)) > 0)
    into v_tiene_nota
    from public.ejecucion_intervencion e
   where e.id = p_ejecucion_id;

  if not coalesce(v_tiene_nota, false) then
    raise exception 'se requiere al menos una nota u observación' using errcode = 'P0001';
  end if;
end;
$$;

create or replace function public.validar_cierre_ejecucion(p_ejecucion_id uuid)
returns void
language plpgsql
as $$
declare
  v_tiene_conformidad boolean;
begin
  perform public.validar_trabajo_para_conformidad(p_ejecucion_id);

  select exists (
    select 1 from public.conformidad_cliente c
    where c.ejecucion_id = p_ejecucion_id
  ) into v_tiene_conformidad;

  if not v_tiene_conformidad then
    raise exception 'se requiere conformidad registrada' using errcode = 'P0001';
  end if;
end;
$$;

-- Helpers internos: no se exponen por PostgREST.
revoke all on function public.validar_trabajo_para_conformidad(uuid) from public;
revoke all on function public.validar_cierre_ejecucion(uuid) from public;

-- ---------------------------------------------------------------------------
-- 9. RLS
-- ---------------------------------------------------------------------------
alter table public.perfil enable row level security;
alter table public.cliente enable row level security;
alter table public.sede enable row level security;
alter table public.equipo enable row level security;
alter table public.tipo_servicio enable row level security;
alter table public.checklist_plantilla enable row level security;
alter table public.orden_trabajo enable row level security;
alter table public.asignacion_ot enable row level security;
alter table public.historial_estado_ot enable row level security;
alter table public.ejecucion_intervencion enable row level security;
alter table public.checklist_respuesta enable row level security;
alter table public.evidencia_foto enable row level security;
alter table public.conformidad_cliente enable row level security;

-- Perfil: cada quien ve el suyo; admin ve todos.
create policy perfil_self on public.perfil
  for select using (id = auth.uid() or public.es_admin());

-- Catálogos: lectura para autenticados; escritura solo admin.
create policy cliente_lectura on public.cliente for select to authenticated using (true);
create policy cliente_admin on public.cliente for all to authenticated using (public.es_admin()) with check (public.es_admin());

create policy sede_lectura on public.sede for select to authenticated using (true);
create policy sede_admin on public.sede for all to authenticated using (public.es_admin()) with check (public.es_admin());

create policy equipo_lectura on public.equipo for select to authenticated using (true);
create policy equipo_admin on public.equipo for all to authenticated using (public.es_admin()) with check (public.es_admin());

create policy tipo_lectura on public.tipo_servicio for select to authenticated using (true);
create policy tipo_admin on public.tipo_servicio for all to authenticated using (public.es_admin()) with check (public.es_admin());

create policy plantilla_lectura on public.checklist_plantilla for select to authenticated using (true);
create policy plantilla_admin on public.checklist_plantilla for all to authenticated using (public.es_admin()) with check (public.es_admin());

-- OTs: admin ve todas; técnico solo las asignadas a él.
create policy ot_lectura on public.orden_trabajo
  for select to authenticated
  using (
    public.es_admin()
    or exists (
      select 1 from public.asignacion_ot a
      where a.ot_id = orden_trabajo.id and a.tecnico_id = auth.uid() and a.activa
    )
  );

create policy ot_admin on public.orden_trabajo
  for insert to authenticated with check (public.es_admin());

create policy asignacion_lectura on public.asignacion_ot
  for select to authenticated
  using (
    public.es_admin()
    or tecnico_id = auth.uid()
  );

create policy asignacion_admin on public.asignacion_ot
  for all to authenticated using (public.es_admin()) with check (public.es_admin());

-- Historial: visible si la OT es visible. Inserción solo vía RPC (security definer).
create policy historial_lectura on public.historial_estado_ot
  for select to authenticated
  using (
    public.es_admin()
    or exists (
      select 1 from public.asignacion_ot a
      where a.ot_id = historial_estado_ot.ot_id and a.tecnico_id = auth.uid() and a.activa
    )
  );

-- Ejecución: dueño de la OT y admin.
create policy ejecucion_lectura on public.ejecucion_intervencion
  for select to authenticated
  using (
    public.es_admin()
    or exists (
      select 1 from public.asignacion_ot a
      where a.ot_id = ejecucion_intervencion.ot_id and a.tecnico_id = auth.uid() and a.activa
    )
  );

create policy ejecucion_escritura on public.ejecucion_intervencion
  for all to authenticated
  using (
    public.es_admin()
    or tecnico_id = auth.uid()
  )
  with check (
    public.es_admin()
    or tecnico_id = auth.uid()
  );

create policy respuesta_lectura on public.checklist_respuesta
  for select to authenticated
  using (
    public.es_admin()
    or exists (
      select 1 from public.ejecucion_intervencion e
      join public.asignacion_ot a on a.ot_id = e.ot_id
      where e.id = checklist_respuesta.ejecucion_id
        and a.tecnico_id = auth.uid() and a.activa
    )
  );

create policy respuesta_escritura on public.checklist_respuesta
  for all to authenticated
  using (
    public.es_admin()
    or exists (
      select 1 from public.ejecucion_intervencion e
      join public.asignacion_ot a on a.ot_id = e.ot_id
      where e.id = checklist_respuesta.ejecucion_id
        and a.tecnico_id = auth.uid() and a.activa
    )
  )
  with check (
    public.es_admin()
    or exists (
      select 1 from public.ejecucion_intervencion e
      join public.asignacion_ot a on a.ot_id = e.ot_id
      where e.id = checklist_respuesta.ejecucion_id
        and a.tecnico_id = auth.uid() and a.activa
    )
  );

create policy evidencia_lectura on public.evidencia_foto
  for select to authenticated
  using (
    public.es_admin()
    or exists (
      select 1 from public.ejecucion_intervencion e
      join public.asignacion_ot a on a.ot_id = e.ot_id
      where e.id = evidencia_foto.ejecucion_id
        and a.tecnico_id = auth.uid() and a.activa
    )
  );

create policy evidencia_escritura on public.evidencia_foto
  for all to authenticated
  using (
    public.es_admin()
    or exists (
      select 1 from public.ejecucion_intervencion e
      join public.asignacion_ot a on a.ot_id = e.ot_id
      where e.id = evidencia_foto.ejecucion_id
        and a.tecnico_id = auth.uid() and a.activa
    )
  )
  with check (
    public.es_admin()
    or exists (
      select 1 from public.ejecucion_intervencion e
      join public.asignacion_ot a on a.ot_id = e.ot_id
      where e.id = evidencia_foto.ejecucion_id
        and a.tecnico_id = auth.uid() and a.activa
    )
  );

create policy conformidad_lectura on public.conformidad_cliente
  for select to authenticated
  using (
    public.es_admin()
    or exists (
      select 1 from public.ejecucion_intervencion e
      join public.asignacion_ot a on a.ot_id = e.ot_id
      where e.id = conformidad_cliente.ejecucion_id
        and a.tecnico_id = auth.uid() and a.activa
    )
  );

create policy conformidad_escritura on public.conformidad_cliente
  for all to authenticated
  using (
    public.es_admin()
    or exists (
      select 1 from public.ejecucion_intervencion e
      join public.asignacion_ot a on a.ot_id = e.ot_id
      where e.id = conformidad_cliente.ejecucion_id
        and a.tecnico_id = auth.uid() and a.activa
    )
  )
  with check (
    public.es_admin()
    or exists (
      select 1 from public.ejecucion_intervencion e
      join public.asignacion_ot a on a.ot_id = e.ot_id
      where e.id = conformidad_cliente.ejecucion_id
        and a.tecnico_id = auth.uid() and a.activa
    )
  );

-- ---------------------------------------------------------------------------
-- 10. Storage (ejecutar una sola vez en cada proyecto)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('evidencias', 'evidencias', false)
on conflict (id) do nothing;

create policy evidencias_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'evidencias');

create policy evidencias_select on storage.objects
  for select to authenticated
  using (bucket_id = 'evidencias');

-- Lectura de archivos solo dueño de la ejecución o admin.
create policy evidencias_lectura on storage.objects
  for select to authenticated
  using (
    bucket_id = 'evidencias'
    and (public.es_admin() or owner = auth.uid())
  );

-- ---------------------------------------------------------------------------
-- 11. Notas de migración desde el mock
-- ---------------------------------------------------------------------------
-- * El mock debe devolver 409 (mismo código que el errcode P0409) cuando
--   estado_esperado no coincide.
-- * El mock debe exigir motivo en los mismos eventos que evento_exige_motivo().
-- * Los IDs del seed son estables para que mobile apunte a los mismos registros.
