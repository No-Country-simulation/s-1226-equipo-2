-- =============================================================================
-- FieldFlow — V3: datos de demo (espejo de contract/seed.json, forma API)
-- UUIDs fijos (rangos 01xx clientes, 02xx sedes, 03xx equipos, 04xx tipos,
-- 05xx usuarios [V1], 06xx OTs, 07xx plantillas, 08xx asignaciones,
-- 09xx ejecuciones, 0axx conformidad).
-- Contraseña de los usuarios: FieldFlow123! (V1__auth.sql).
-- =============================================================================

insert into cliente (id, nombre, contacto, telefono, email) values
    ('00000000-0000-0000-0000-000000000101', 'Hotel Aurora', 'Lucía Pardo', '+57 601 555 0101', 'operaciones@hotelaurora.demo'),
    ('00000000-0000-0000-0000-000000000102', 'Clínica San Rafael', 'Jorge Nieto', '+57 601 555 0102', 'mantenimiento@clinicasanrafael.demo');

insert into sede (id, cliente_id, nombre, direccion, referencia, ciudad, zona_horaria) values
    ('00000000-0000-0000-0000-000000000201', '00000000-0000-0000-0000-000000000101', 'Torre Norte', 'Calle 93 #15-20', 'Recepción en el lobby, pedir llave de cuarto técnico', 'Bogotá', 'America/Bogota'),
    ('00000000-0000-0000-0000-000000000202', '00000000-0000-0000-0000-000000000101', 'Sede Campestre', 'Km 4 vía La Calera', 'Portón negro, anunciarse en caseta', 'Bogotá', 'America/Bogota'),
    ('00000000-0000-0000-0000-000000000203', '00000000-0000-0000-0000-000000000102', 'Urgencias', 'Carrera 7 #80-15', 'Ingreso por puerta de servicios', 'Bogotá', 'America/Bogota');

insert into equipo (id, sede_id, nombre, marca, modelo, numero_serie, criticidad) values
    ('00000000-0000-0000-0000-000000000301', '00000000-0000-0000-0000-000000000201', 'Ascensor principal', 'Otis', 'Gen2', 'OT-AS-8891', 'alta'),
    ('00000000-0000-0000-0000-000000000302', '00000000-0000-0000-0000-000000000201', 'Bomba hidráulica', 'Grundfos', 'CR 15-5', 'GR-CR-2231', 'media'),
    ('00000000-0000-0000-0000-000000000303', '00000000-0000-0000-0000-000000000202', 'Caldera', 'Bosch', 'TR-500', 'BO-TR-7710', 'critica'),
    ('00000000-0000-0000-0000-000000000304', '00000000-0000-0000-0000-000000000203', 'Planta eléctrica', 'Caterpillar', 'DE-150', 'CAT-150-4412', 'critica');

insert into tipo_servicio (id, codigo, nombre, duracion_estimada_min, requiere_foto, requiere_firma) values
    ('00000000-0000-0000-0000-000000000401', 'CORRECTIVO', 'Mantenimiento correctivo', 120, true, true),
    ('00000000-0000-0000-0000-000000000402', 'PREVENTIVO', 'Inspección preventiva', 60, true, true);

insert into checklist_plantilla (id, tipo_servicio_id, version, items) values
    ('00000000-0000-0000-0000-000000000701', '00000000-0000-0000-0000-000000000401', 1,
     '[{"id":"item_1","etiqueta":"Verificar estado general del equipo","tipo":"booleano"},{"id":"item_2","etiqueta":"Revisar conexiones y cableado","tipo":"booleano"},{"id":"item_3","etiqueta":"Medir voltaje de operación","tipo":"numero"},{"id":"item_4","etiqueta":"Probar funcionamiento tras intervención","tipo":"booleano"},{"id":"item_5","etiqueta":"Limpiar y dejar área de trabajo","tipo":"booleano"}]'),
    ('00000000-0000-0000-0000-000000000702', '00000000-0000-0000-0000-000000000402', 1,
     '[{"id":"item_1","etiqueta":"Inspección visual sin novedades","tipo":"booleano"},{"id":"item_2","etiqueta":"Registrar horómetro","tipo":"numero"},{"id":"item_3","etiqueta":"Confirmar ausencia de fugas","tipo":"booleano"},{"id":"item_4","etiqueta":"Anotar recomendaciones","tipo":"texto"}]');

insert into orden_trabajo (id, codigo, cliente_id, sede_id, equipo_id, tipo_servicio_id,
                           prioridad, estado, descripcion, ventana_inicio, ventana_fin, duracion_min) values
    ('00000000-0000-0000-0000-000000000601', 'OT-2026-0001',
     '00000000-0000-0000-0000-000000000101', '00000000-0000-0000-0000-000000000201',
     '00000000-0000-0000-0000-000000000301', '00000000-0000-0000-0000-000000000401',
     'alta', 'asignada', 'Ascensor se detiene entre pisos 3 y 4. Reportado por recepción.',
     '2026-12-10T14:00:00Z', '2026-12-10T16:00:00Z', 120),
    ('00000000-0000-0000-0000-000000000602', 'OT-2026-0002',
     '00000000-0000-0000-0000-000000000102', '00000000-0000-0000-0000-000000000203',
     '00000000-0000-0000-0000-000000000304', '00000000-0000-0000-0000-000000000402',
     'critica', 'en_ejecucion', 'Inspección de planta eléctrica por corte de energía en urgencias.',
     '2026-12-10T12:00:00Z', '2026-12-10T13:30:00Z', 90),
    ('00000000-0000-0000-0000-000000000603', 'OT-2026-0009',
     '00000000-0000-0000-0000-000000000101', '00000000-0000-0000-0000-000000000201',
     '00000000-0000-0000-0000-000000000301', '00000000-0000-0000-0000-000000000401',
     'media', 'finalizada', 'Mantenimiento correctivo de puerta del ascensor.',
     '2026-12-09T19:00:00Z', '2026-12-09T21:00:00Z', 120);

insert into asignacion_ot (id, ot_id, tecnico_id, es_dueno, ventana_inicio, ventana_fin, asignada_en, activa) values
    ('00000000-0000-0000-0000-000000000801', '00000000-0000-0000-0000-000000000601',
     '00000000-0000-0000-0000-000000000502', true,
     '2026-12-10T14:00:00Z', '2026-12-10T16:00:00Z', '2026-12-08T15:00:00Z', true),
    ('00000000-0000-0000-0000-000000000802', '00000000-0000-0000-0000-000000000602',
     '00000000-0000-0000-0000-000000000503', true,
     '2026-12-10T12:00:00Z', '2026-12-10T13:30:00Z', '2026-12-08T15:05:00Z', true),
    ('00000000-0000-0000-0000-000000000803', '00000000-0000-0000-0000-000000000603',
     '00000000-0000-0000-0000-000000000502', true,
     '2026-12-09T19:00:00Z', '2026-12-09T21:00:00Z', '2026-12-07T13:00:00Z', true);

insert into historial_estado_ot (ot_id, estado_anterior, estado_nuevo, evento, motivo, actor_id, ocurrido_en) values
    ('00000000-0000-0000-0000-000000000601', 'pendiente', 'asignada', 'asignar', null,
     '00000000-0000-0000-0000-000000000501', '2026-12-08T15:00:00Z'),
    ('00000000-0000-0000-0000-000000000602', 'pendiente', 'asignada', 'asignar', null,
     '00000000-0000-0000-0000-000000000501', '2026-12-08T15:05:00Z'),
    ('00000000-0000-0000-0000-000000000602', 'asignada', 'en_camino', 'iniciar_viaje', null,
     '00000000-0000-0000-0000-000000000503', '2026-12-10T11:55:00Z'),
    ('00000000-0000-0000-0000-000000000602', 'en_camino', 'en_ejecucion', 'iniciar_trabajo', null,
     '00000000-0000-0000-0000-000000000503', '2026-12-10T12:15:00Z'),
    ('00000000-0000-0000-0000-000000000603', 'pendiente', 'asignada', 'asignar', null,
     '00000000-0000-0000-0000-000000000501', '2026-12-07T13:00:00Z'),
    ('00000000-0000-0000-0000-000000000603', 'asignada', 'en_camino', 'iniciar_viaje', null,
     '00000000-0000-0000-0000-000000000502', '2026-12-09T18:50:00Z'),
    ('00000000-0000-0000-0000-000000000603', 'en_camino', 'en_ejecucion', 'iniciar_trabajo', null,
     '00000000-0000-0000-0000-000000000502', '2026-12-09T19:20:00Z'),
    ('00000000-0000-0000-0000-000000000603', 'en_ejecucion', 'pendiente_conformidad', 'completar_trabajo', null,
     '00000000-0000-0000-0000-000000000502', '2026-12-09T20:30:00Z'),
    ('00000000-0000-0000-0000-000000000603', 'pendiente_conformidad', 'finalizada', 'finalizar', null,
     '00000000-0000-0000-0000-000000000501', '2026-12-09T20:40:00Z');

insert into ejecucion_intervencion (id, ot_id, tecnico_id, numero_ejecucion, notas, observaciones,
                                    mediciones, iniciada_en, cerrada_en) values
    ('00000000-0000-0000-0000-000000000901', '00000000-0000-0000-0000-000000000602',
     '00000000-0000-0000-0000-000000000503', 1,
     'Se revisó nivel de aceite y batería.', 'Planta arranca sin novedad.',
     '[{"nombre":"Voltaje de salida","valor":"220","unidad":"V"}]',
     '2026-12-10T12:15:00Z', null),
    ('00000000-0000-0000-0000-000000000902', '00000000-0000-0000-0000-000000000603',
     '00000000-0000-0000-0000-000000000502', 1,
     'Se ajustó guía de puerta y se lubricó mecanismo.', 'Cliente reporta funcionamiento normal.',
     '[{"nombre":"Holgura de puerta","valor":"2","unidad":"mm"}]',
     '2026-12-09T19:20:00Z', '2026-12-09T20:30:00Z');

insert into checklist_respuesta (id, ejecucion_id, item_id, etiqueta, tipo, resultado, valor, observacion, completado, actualizado_en) values
    ('00000000-0000-0000-0000-000000000911', '00000000-0000-0000-0000-000000000901',
     'item_1', 'Inspección visual sin novedades', 'booleano', 'si', null, null, true, '2026-12-10T12:40:00Z'),
    ('00000000-0000-0000-0000-000000000912', '00000000-0000-0000-0000-000000000901',
     'item_2', 'Registrar horómetro', 'numero', '1250', 1250, null, true, '2026-12-10T12:41:00Z'),
    ('00000000-0000-0000-0000-000000000913', '00000000-0000-0000-0000-000000000901',
     'item_3', 'Confirmar ausencia de fugas', 'booleano', 'si', null, null, true, '2026-12-10T12:42:00Z'),
    ('00000000-0000-0000-0000-000000000914', '00000000-0000-0000-0000-000000000901',
     'item_4', 'Anotar recomendaciones', 'texto', 'Cambiar filtro en próximo servicio', null, null, true, '2026-12-10T12:43:00Z'),
    ('00000000-0000-0000-0000-000000000921', '00000000-0000-0000-0000-000000000902',
     'item_1', 'Verificar estado general del equipo', 'booleano', 'si', null, null, true, '2026-12-09T19:50:00Z'),
    ('00000000-0000-0000-0000-000000000922', '00000000-0000-0000-0000-000000000902',
     'item_2', 'Revisar conexiones y cableado', 'booleano', 'si', null, null, true, '2026-12-09T19:51:00Z'),
    ('00000000-0000-0000-0000-000000000923', '00000000-0000-0000-0000-000000000902',
     'item_3', 'Medir voltaje de operación', 'numero', '219', 219, null, true, '2026-12-09T19:52:00Z'),
    ('00000000-0000-0000-0000-000000000924', '00000000-0000-0000-0000-000000000902',
     'item_4', 'Probar funcionamiento tras intervención', 'booleano', 'si', null, null, true, '2026-12-09T19:53:00Z'),
    ('00000000-0000-0000-0000-000000000925', '00000000-0000-0000-0000-000000000902',
     'item_5', 'Limpiar y dejar área de trabajo', 'booleano', 'si', null, null, true, '2026-12-09T19:54:00Z');

insert into conformidad_cliente (id, ejecucion_id, firmante_nombre, firmante_cargo, resultado,
                                 comentario, firma_storage_path, registrada_en, registrada_por) values
    ('00000000-0000-0000-0000-000000000a01', '00000000-0000-0000-0000-000000000902',
     'Lucía Pardo', 'Jefa de operaciones', 'conforme_con_observaciones',
     'Se recomienda revisar la puerta cada 6 meses.',
     'firmas/demo/OT-2026-0009.png', '2026-12-09T20:35:00Z',
     '00000000-0000-0000-0000-000000000501');
