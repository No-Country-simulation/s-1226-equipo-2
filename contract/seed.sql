-- =============================================================================
-- FieldFlow — Seed de demo (Supabase)
-- Ejecutar DESPUÉS de contract/schema.sql.
--
-- PRERREQUISITO: crea primero estos usuarios en Supabase → Authentication:
--   admin@fieldflow.demo      / FieldFlow123!   (rol admin)
--   carlos.tecnico@fieldflow.demo / FieldFlow123! (rol tecnico)
--   andrea.tecnico@fieldflow.demo / FieldFlow123! (rol tecnico)
--
-- El script resuelve los UUID reales desde auth.users por email, así que los
-- ids de OT/cliente/sede/equipo son estables y los de usuario no importan.
-- =============================================================================

do $seed$
declare
  v_admin   uuid;
  v_carlos  uuid;
  v_andrea  uuid;
  v_hoy     date := current_date;
begin
  select id into v_admin  from auth.users where email = 'admin@fieldflow.demo';
  select id into v_carlos from auth.users where email = 'carlos.tecnico@fieldflow.demo';
  select id into v_andrea from auth.users where email = 'andrea.tecnico@fieldflow.demo';

  if v_admin is null or v_carlos is null or v_andrea is null then
    raise exception 'Crea primero los 3 usuarios de demo en Supabase Auth (ver cabecera del archivo).';
  end if;

  -- ---------------------------------------------------------------- perfiles
  insert into public.perfil (id, rol, nombre, telefono) values
    (v_admin,  'admin',   'Diana Admin',      '+57 300 000 0001'),
    (v_carlos, 'tecnico', 'Carlos Méndez',    '+57 300 000 0002'),
    (v_andrea, 'tecnico', 'Andrea Ríos',      '+57 300 000 0003')
  on conflict (id) do update
    set rol = excluded.rol, nombre = excluded.nombre, telefono = excluded.telefono;

  -- ---------------------------------------------------------------- clientes
  insert into public.cliente (id, nombre, contacto, telefono, email) values
    ('00000000-0000-0000-0000-000000000101', 'Hotel Aurora', 'Lucía Pardo', '+57 601 555 0101', 'operaciones@hotelaurora.demo'),
    ('00000000-0000-0000-0000-000000000102', 'Clínica San Rafael', 'Jorge Nieto', '+57 601 555 0102', 'mantenimiento@clinicasanrafael.demo')
  on conflict (id) do nothing;

  -- ---------------------------------------------------------------- sedes
  insert into public.sede (id, cliente_id, nombre, direccion, referencia, ciudad) values
    ('00000000-0000-0000-0000-000000000201', '00000000-0000-0000-0000-000000000101', 'Torre Norte', 'Calle 93 #15-20', 'Recepción en el lobby, pedir llave de cuarto técnico', 'Bogotá'),
    ('00000000-0000-0000-0000-000000000202', '00000000-0000-0000-0000-000000000101', 'Sede Campestre', 'Km 4 vía La Calera', 'Portón negro, anunciarse en caseta', 'Bogotá'),
    ('00000000-0000-0000-0000-000000000203', '00000000-0000-0000-0000-000000000102', 'Urgencias', 'Carrera 7 #80-15', 'Ingreso por puerta de servicios', 'Bogotá')
  on conflict (id) do nothing;

  -- ---------------------------------------------------------------- equipos
  insert into public.equipo (id, sede_id, nombre, marca, modelo, numero_serie, criticidad) values
    ('00000000-0000-0000-0000-000000000301', '00000000-0000-0000-0000-000000000201', 'Ascensor principal', 'Otis', 'Gen2', 'OT-AS-8891', 'alta'),
    ('00000000-0000-0000-0000-000000000302', '00000000-0000-0000-0000-000000000201', 'Bomba hidráulica', 'Grundfos', 'CR 15-5', 'GR-CR-2231', 'media'),
    ('00000000-0000-0000-0000-000000000303', '00000000-0000-0000-0000-000000000202', 'Caldera', 'Bosch', 'TR-500', 'BO-TR-7710', 'critica'),
    ('00000000-0000-0000-0000-000000000304', '00000000-0000-0000-0000-000000000203', 'Planta eléctrica', 'Caterpillar', 'DE-150', 'CAT-150-4412', 'critica')
  on conflict (id) do nothing;

  -- ---------------------------------------------------------------- tipos + plantilla
  insert into public.tipo_servicio (id, codigo, nombre, duracion_estimada_min, requiere_foto, requiere_firma) values
    ('00000000-0000-0000-0000-000000000401', 'CORRECTIVO', 'Mantenimiento correctivo', 120, true, true),
    ('00000000-0000-0000-0000-000000000402', 'PREVENTIVO', 'Inspección preventiva', 60, true, true)
  on conflict (id) do nothing;

  insert into public.checklist_plantilla (id, tipo_servicio_id, version, items) values
    ('00000000-0000-0000-0000-000000000701', '00000000-0000-0000-0000-000000000401', 1, '[
      {"id":"item_1","etiqueta":"Verificar estado general del equipo","tipo":"booleano"},
      {"id":"item_2","etiqueta":"Revisar conexiones y cableado","tipo":"booleano"},
      {"id":"item_3","etiqueta":"Medir voltaje de operación","tipo":"numero"},
      {"id":"item_4","etiqueta":"Probar funcionamiento tras intervención","tipo":"booleano"},
      {"id":"item_5","etiqueta":"Limpiar y dejar área de trabajo","tipo":"booleano"}
    ]'::jsonb)
  on conflict (id) do nothing;

  insert into public.checklist_plantilla (id, tipo_servicio_id, version, items) values
    ('00000000-0000-0000-0000-000000000702', '00000000-0000-0000-0000-000000000402', 1, '[
      {"id":"item_1","etiqueta":"Inspección visual sin novedades","tipo":"booleano"},
      {"id":"item_2","etiqueta":"Registrar horómetro","tipo":"numero"},
      {"id":"item_3","etiqueta":"Confirmar ausencia de fugas","tipo":"booleano"},
      {"id":"item_4","etiqueta":"Anotar recomendaciones","tipo":"texto"}
    ]'::jsonb)
  on conflict (id) do nothing;

  -- ---------------------------------------------------------------- OTs
  -- OT 1: asignada para HOY (la que se ejecuta en la demo).
  insert into public.orden_trabajo
    (id, codigo, cliente_id, sede_id, equipo_id, tipo_servicio_id, prioridad, estado,
     descripcion, ventana_inicio, ventana_fin, duracion_min)
  values
    ('00000000-0000-0000-0000-000000000601', 'OT-' || to_char(v_hoy, 'YYYY') || '-0001',
     '00000000-0000-0000-0000-000000000101', '00000000-0000-0000-0000-000000000201',
     '00000000-0000-0000-0000-000000000301', '00000000-0000-0000-0000-000000000401',
     'alta', 'asignada',
     'Ascensor se detiene entre pisos 3 y 4. Reportado por recepción.',
     (v_hoy + time '09:00') at time zone 'America/Bogota',
     (v_hoy + time '11:00') at time zone 'America/Bogota',
     120)
  on conflict (id) do nothing;

  -- OT 2: en ejecución (para mostrar estado intermedio).
  insert into public.orden_trabajo
    (id, codigo, cliente_id, sede_id, equipo_id, tipo_servicio_id, prioridad, estado,
     descripcion, ventana_inicio, ventana_fin, duracion_min)
  values
    ('00000000-0000-0000-0000-000000000602', 'OT-' || to_char(v_hoy, 'YYYY') || '-0002',
     '00000000-0000-0000-0000-000000000102', '00000000-0000-0000-0000-000000000203',
     '00000000-0000-0000-0000-000000000304', '00000000-0000-0000-0000-000000000402',
     'critica', 'en_ejecucion',
     'Inspección de planta eléctrica por corte de energía en urgencias.',
     (v_hoy + time '07:00') at time zone 'America/Bogota',
     (v_hoy + time '08:30') at time zone 'America/Bogota',
     90)
  on conflict (id) do nothing;

  -- OT 3: finalizada ayer, para alimentar el historial del equipo.
  insert into public.orden_trabajo
    (id, codigo, cliente_id, sede_id, equipo_id, tipo_servicio_id, prioridad, estado,
     descripcion, ventana_inicio, ventana_fin, duracion_min)
  values
    ('00000000-0000-0000-0000-000000000603', 'OT-' || to_char(v_hoy - 1, 'YYYY') || '-0009',
     '00000000-0000-0000-0000-000000000101', '00000000-0000-0000-0000-000000000201',
     '00000000-0000-0000-0000-000000000301', '00000000-0000-0000-0000-000000000401',
     'media', 'finalizada',
     'Mantenimiento correctivo de puerta del ascensor.',
     ((v_hoy - 1) + time '14:00') at time zone 'America/Bogota',
     ((v_hoy - 1) + time '16:00') at time zone 'America/Bogota',
     120)
  on conflict (id) do nothing;

  -- ---------------------------------------------------------------- asignaciones
  insert into public.asignacion_ot (id, ot_id, tecnico_id, es_dueno, ventana_inicio, ventana_fin) values
    ('00000000-0000-0000-0000-000000000801', '00000000-0000-0000-0000-000000000601', v_carlos, true,
     (v_hoy + time '09:00') at time zone 'America/Bogota',
     (v_hoy + time '11:00') at time zone 'America/Bogota'),
    ('00000000-0000-0000-0000-000000000802', '00000000-0000-0000-0000-000000000602', v_andrea, true,
     (v_hoy + time '07:00') at time zone 'America/Bogota',
     (v_hoy + time '08:30') at time zone 'America/Bogota'),
    ('00000000-0000-0000-0000-000000000803', '00000000-0000-0000-0000-000000000603', v_carlos, true,
     ((v_hoy - 1) + time '14:00') at time zone 'America/Bogota',
     ((v_hoy - 1) + time '16:00') at time zone 'America/Bogota')
  on conflict (id) do nothing;

  -- ---------------------------------------------------------------- historial
  insert into public.historial_estado_ot
    (ot_id, estado_anterior, estado_nuevo, evento, motivo, actor_id, ocurrido_en)
  values
    ('00000000-0000-0000-0000-000000000601', 'pendiente', 'asignada', 'asignar', null, v_admin,
      now() - interval '2 days'),
    ('00000000-0000-0000-0000-000000000602', 'pendiente', 'asignada', 'asignar', null, v_admin,
      now() - interval '2 days'),
    ('00000000-0000-0000-0000-000000000602', 'asignada', 'en_camino', 'iniciar_viaje', null, v_andrea,
      now() - interval '3 hours'),
    ('00000000-0000-0000-0000-000000000602', 'en_camino', 'en_ejecucion', 'iniciar_trabajo', null, v_andrea,
      now() - interval '2 hours'),
    ('00000000-0000-0000-0000-000000000603', 'pendiente', 'asignada', 'asignar', null, v_admin,
      now() - interval '3 days'),
    ('00000000-0000-0000-0000-000000000603', 'asignada', 'en_camino', 'iniciar_viaje', null, v_carlos,
      now() - interval '1 day'),
    ('00000000-0000-0000-0000-000000000603', 'en_camino', 'en_ejecucion', 'iniciar_trabajo', null, v_carlos,
      now() - interval '1 day' + interval '20 minutes'),
    ('00000000-0000-0000-0000-000000000603', 'en_ejecucion', 'pendiente_conformidad', 'completar_trabajo', null, v_carlos,
      now() - interval '1 day' + interval '90 minutes'),
    ('00000000-0000-0000-0000-000000000603', 'pendiente_conformidad', 'finalizada', 'finalizar', null, v_admin,
      now() - interval '1 day' + interval '100 minutes');

  -- ---------------------------------------------------------------- ejecución OT 2 (en curso)
  insert into public.ejecucion_intervencion
    (id, ot_id, tecnico_id, numero_ejecucion, notas, observaciones, mediciones)
  values
    ('00000000-0000-0000-0000-000000000901', '00000000-0000-0000-0000-000000000602', v_andrea, 1,
     'Se revisó nivel de aceite y batería.',
     'Planta arranca sin novedad.', '[{"nombre":"Voltaje de salida","valor":"220","unidad":"V"}]'::jsonb)
  on conflict (id) do nothing;

  insert into public.checklist_respuesta
    (ejecucion_id, item_id, etiqueta, tipo, resultado, valor, completado)
  values
    ('00000000-0000-0000-0000-000000000901', 'item_1', 'Inspección visual sin novedades', 'booleano', 'si', null, true),
    ('00000000-0000-0000-0000-000000000901', 'item_2', 'Registrar horómetro', 'numero', '1250', 1250, true),
    ('00000000-0000-0000-0000-000000000901', 'item_3', 'Confirmar ausencia de fugas', 'booleano', 'si', null, true),
    ('00000000-0000-0000-0000-000000000901', 'item_4', 'Anotar recomendaciones', 'texto', 'Cambiar filtro en próximo servicio', null, true)
  on conflict (ejecucion_id, item_id) do nothing;

  -- ---------------------------------------------------------------- ejecución OT 3 (finalizada)
  insert into public.ejecucion_intervencion
    (id, ot_id, tecnico_id, numero_ejecucion, notas, observaciones, mediciones, iniciada_en, cerrada_en)
  values
    ('00000000-0000-0000-0000-000000000902', '00000000-0000-0000-0000-000000000603', v_carlos, 1,
     'Se ajustó guía de puerta y se lubricó mecanismo.',
     'Cliente reporta funcionamiento normal.', '[{"nombre":"Holgura de puerta","valor":"2","unidad":"mm"}]'::jsonb,
     now() - interval '1 day' + interval '20 minutes',
     now() - interval '1 day' + interval '90 minutes')
  on conflict (id) do nothing;

  insert into public.checklist_respuesta
    (ejecucion_id, item_id, etiqueta, tipo, resultado, valor, completado)
  values
    ('00000000-0000-0000-0000-000000000902', 'item_1', 'Verificar estado general del equipo', 'booleano', 'si', null, true),
    ('00000000-0000-0000-0000-000000000902', 'item_2', 'Revisar conexiones y cableado', 'booleano', 'si', null, true),
    ('00000000-0000-0000-0000-000000000902', 'item_3', 'Medir voltaje de operación', 'numero', '219', 219, true),
    ('00000000-0000-0000-0000-000000000902', 'item_4', 'Probar funcionamiento tras intervención', 'booleano', 'si', null, true),
    ('00000000-0000-0000-0000-000000000902', 'item_5', 'Limpiar y dejar área de trabajo', 'booleano', 'si', null, true)
  on conflict (ejecucion_id, item_id) do nothing;

  insert into public.conformidad_cliente
    (ejecucion_id, firmante_nombre, firmante_cargo, resultado, comentario,
     firma_storage_path, registrada_por)
  values
    ('00000000-0000-0000-0000-000000000902', 'Lucía Pardo', 'Jefa de operaciones',
     'conforme_con_observaciones', 'Se recomienda revisar la puerta cada 6 meses.',
     'firmas/demo/OT-2026-0009.png', v_carlos)
  on conflict (ejecucion_id) do nothing;
end
$seed$;

-- ---------------------------------------------------------------------------
-- Verificación rápida
-- ---------------------------------------------------------------------------
select o.codigo, o.estado, o.prioridad, c.nombre as cliente, s.nombre as sede, e.nombre as equipo
from public.orden_trabajo o
join public.cliente c on c.id = o.cliente_id
join public.sede s on s.id = o.sede_id
join public.equipo e on e.id = o.equipo_id
order by o.codigo;
