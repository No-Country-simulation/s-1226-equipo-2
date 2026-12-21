# Matriz de trazabilidad: brief → contrato → datos de demo

- **Tarea:** DATOS-02 (`openspec/changes/feat-datos/`)
- **Versión:** borrador 3 · 2026-12-21 (investigación del estado del arte y datos de prueba) · pendiente de revisión del Product Engineer y del TL
- **Fuentes:** brief del reto FieldFlow (No Country); `contract/openapi.yaml` 0.2.1; `contract/seed.json` (`fecha_base` 2026-12-10); `contract/schema.sql` (solo referencia, ADR-0006); `Decisiones-MVP.md`; `FieldFlow-MVP.md`. Commit revisado: `82253e6`.

## En pocas palabras

El brief del reto dice qué necesita saber el cliente: 8 preguntas (¿qué cliente solicitó el servicio?, ¿dónde está el equipo?, ¿cuál es su estado actual?…) y 7 dolores (falta de trazabilidad, información dispersa…). Esta matriz busca, para cada uno, **el dato del contrato que lo responde**. Si el dato existe, lo anota; si falta, lo registra como **brecha** y propone qué hacer. Así nadie tiene que adivinar si la app cumple el brief: se puede revisar fila por fila.

```mermaid
flowchart LR
    p["Pregunta o dolor del brief<br/>ej.: P8, ¿cuál es el estado<br/>actual del equipo?"] --> c{"¿Hay un campo<br/>en el contrato?"}
    c -- "sí" --> ok["✅ Cubre<br/>se anota el campo"]
    c -- "en parte" --> parcial["⚠️ Cubre en parte<br/>se anota qué falta"]
    c -- "no" --> brecha["❌ Brecha<br/>ej.: B-02 propone estado_operativo"]
    parcial --> decision["Decisión: asumir, proponer al contrato,<br/>dejar fuera del MVP o preguntar"]
    brecha --> decision
```

Lo que cada brecha cambia en el frontend, el backend y los datos está explicado, con ejemplos, en `modelo-de-datos.md` §5.

## Cómo leer este documento

- **Estado:** ✅ cubre · ⚠️ cubre en parte · ❌ brecha (no hay dato).
- **Decisión propuesta:** *Asumir* (se acepta en el MVP y se documenta) · *Proponer* (cambio al contrato, ver §4) · *Fuera del MVP* · *Preguntar* (lo decide el TL o el equipo).
- Los campos se escriben como `Esquema.campo`, con los nombres del contrato.
- Los supuestos (§3) son **supuestos de diseño**: el reto es una simulación y no hay una empresa real para validarlos con entrevistas o registros.

---

## 1. Las 8 preguntas del brief

| # | Pregunta | Dónde está en el contrato | En `seed.json` | Estado | Brecha y decisión |
|---|---|---|---|---|---|
| P1 | ¿Qué cliente solicitó el servicio? | `OTResumen.cliente` (`nombre`, `contacto`, `telefono`) | `clientes`, `ordenes_trabajo.cliente_id` | ⚠️ | Se sabe el cliente, pero no quién lo pidió, por qué canal ni cuándo; hoy solo queda en el texto de `descripcion` ("Reportado por recepción"). La OT tampoco expone su fecha de creación. **Proponer B-01 y B-06.** |
| P2 | ¿Dónde está el equipo? | `OTResumen.sede` (`direccion`, `referencia`, `ciudad`, `zona_horaria`) y `OTResumen.equipo` | `sedes`, `equipos.sede_id` | ✅ | Suficiente para llegar al lugar. Para planificar por cercanía faltan zona o coordenadas (**B-09, fuera del MVP**). |
| P3 | ¿Qué trabajo debía realizarse? | `OTResumen.tipo_servicio`, `OTResumen.prioridad`, `OTDetalle.descripcion`, `OTDetalle.duracion_min`, `OTDetalle.plantilla_checklist` | `tipos_servicio`, `checklist_plantillas`, `ordenes_trabajo.descripcion` | ✅ | — |
| P4 | ¿Qué técnico fue asignado? | `OTDetalle.asignaciones[]` (`tecnico`, `es_dueno`, `ventana_inicio`, `ventana_fin`) | `asignaciones` | ✅ | Las reasignaciones quedan como eventos (`asignar`, `mover_agenda`) en `OTDetalle.historial`, pero sin el técnico ni la ventana anteriores (**B-10, fuera del MVP**). |
| P5 | ¿Qué se hizo? | `OTDetalle.ultima_ejecucion` (`checklist`, `mediciones`, `notas`, `observaciones`) | `ejecuciones` | ⚠️ | Solo se expone la **última** ejecución. Reprogramar o rechazar la conformidad abre una nueva (regla 7 de `Decisiones-MVP.md` §3), y las anteriores no se ven desde la OT. **Proponer B-03.** |
| P6 | ¿Cuándo se realizó? | `Ejecucion.iniciada_en`, `Ejecucion.cerrada_en`, `HistorialEstado.ocurrido_en` | `ejecuciones`, `historial` | ⚠️ | Correcto en la demo, que trabaja en línea. Con offline real, el backend sellaría la hora de sincronización y no la del trabajo ("el backend pone los timestamps"). **Proponer B-07 para la fase con backend Java.** |
| P7 | ¿Qué evidencia existe? | `Ejecucion.evidencias[]` (fotos), `Ejecucion.checklist`, `Ejecucion.notas`, `Ejecucion.conformidad` (`resultado`, `firma_url`, `firmante_nombre`, `firmante_cargo`) | `ejecuciones[].evidencias`, `ejecuciones[].conformidad` | ⚠️ | Las fotos son "recomendadas" (regla 4 del README) aunque `TipoServicioRef.requiere_foto = true`. La OT-2026-0009 del seed está finalizada sin fotos. **Propuesta B-08: foto obligatoria** cuando el tipo la requiere (cambia el resultado de K1). |
| P8 | ¿Cuál es el estado actual del equipo? | — (`EquipoRef` solo trae `criticidad`) | — | ❌ | No existe. El contrato dice que `finalizar` "actualiza el equipo", pero ningún campo del API muestra esa actualización; `ultimo_mantenimiento_at` existe solo en `schema.sql`. **Proponer B-02:** lo declara el técnico al completar el trabajo y el admin puede corregirlo. |

---

## 2. Los 7 dolores del brief

| # | Dolor | Qué lo cubre en el MVP | Estado | Brecha y decisión |
|---|---|---|---|---|
| D1 | Falta de trazabilidad | `OTDetalle.historial` (solo se agrega, nunca se edita; con `actor` y `motivo`) y transiciones con `estado_esperado` | ⚠️ | Visitas múltiples (**B-03**). Las ediciones de la ejecución (checklist, notas) no quedan auditadas: la "auditoría avanzada" está fuera del MVP (`Decisiones-MVP.md` §5). |
| D2 | Información dispersa | `OTDetalle` reúne cliente, sede, equipo, tipo, técnicos, checklist, ejecución e historial | ✅ | Se mide con K2 (ficha completa al asignar). |
| D3 | Dificultad para planificar técnicos (disponibilidad, tipo de servicio, ubicación, agenda, prioridad, duración) | Validación de solapamiento (`409 agenda_conflicto`), `prioridad`, `duracion_min`, `tipo_servicio` | ⚠️ | No hay especialidades por técnico ni zona de la sede, y la agenda editable es "Won't". **Fuera del MVP (B-09).** Sugerencia: una agenda de solo lectura con las asignaciones que ya existen (`consolidacion-fuentes.md` §6.3). |
| D4 | Dificultad para hacer seguimiento | `OtEstado` (los 7 estados del brief más `cancelada`) y `GET /ots` con filtros `desde`, `hasta` y `estado` | ⚠️ | Sin fecha de creación no se puede medir la antigüedad de las OTs pendientes (K6). **Proponer B-01.** |
| D5 | Falta de evidencia del trabajo | Dos puertas: checklist + ≥1 nota para pasar a `pendiente_conformidad`; conformidad registrada para `finalizada` | ⚠️ | Foto opcional (**B-08**). La firma es "operativa", sin valor legal: riesgo aceptado (`Decisiones-MVP.md` §4). |
| D6 | Historial de equipos difícil de consultar (fallas, reparaciones, componentes, último mantenimiento, tareas previas) | `GET /equipos/{equipo_id}/historial` (`codigo`, `estado`, `fecha`, `resumen`, `tecnico`) | ⚠️ | Fallas, causas y componentes solo como texto libre (`resumen`, `notas`): no se pueden contar ni comparar. **Preguntar B-05.** Último mantenimiento: **B-02**. |
| D7 | Mantenimiento preventivo y recurrencias | Existe el tipo `PREVENTIVO`, sin recurrencias | ❌ | RF-09 está fuera del MVP (`Decisiones-MVP.md` §5). **Fuera del MVP**; mencionarlo en la demo como siguiente paso. |

---

## 3. Supuestos del brief

Lo que el brief da por hecho sin decirlo. Cada supuesto tiene una decisión para que no se convierta en un requisito escondido.

| ID | El brief da por hecho que… | Cómo lo resuelve hoy el MVP | Riesgo para datos o indicadores | Decisión |
|---|---|---|---|---|
| S-01 | Toda intervención tiene un equipo y la jerarquía Cliente → Sede → Equipo es limpia | `equipo_id` es obligatorio al crear la OT (`OtCrearRequest`) | Un trabajo sobre la sede (infraestructura) obliga a elegir un equipo cualquiera y ensucia su historial | **Respondido con evidencia de la industria:** los sistemas de mantenimiento del mercado (IBM Maximo, Dynamics 365 Field Service, Siemens Asset Essentials, Infor EAM) permiten OTs sobre un equipo **o** sobre una ubicación o sede, así que el supuesto es falso. **Propuesta MVP:** mantener el equipo obligatorio y crear en cada sede un equipo "Instalaciones generales" para los trabajos sin equipo; hacer `equipo_id` opcional queda para después del MVP |
| S-02 | Existe un maestro de equipos al día (identificador, serie, criticidad) | Catálogos por seed, sin CRUD | Un equipo no registrado no puede tener OT | **Asumir** (demo) |
| S-03 | El "estado actual del equipo" es un dato simple | No existe | P8 queda sin respuesta | **Proponer B-02** (la industria lo confirma, §3.1) |
| S-04 | El flujo es lineal (solicitud → … → historial) | Máquina de estados con retrocesos (`reprogramar`, `rechazo_conformidad`, `cancelar`) y varias ejecuciones por OT | Indicadores que suponen una sola ejecución por OT cuentan mal | Ya resuelto en el contrato; los indicadores distinguen OT y ejecución. La OT de seguimiento llega con B-06 (§3.1) |
| S-05 | Asignación y agenda son lo mismo y cada OT tiene un técnico | `asignaciones[]` con un solo dueño (`es_dueno`) y ventana; solapamiento validado | Bajo | Ya resuelto |
| S-06 | "Disponible" significa no tener otra OT a esa hora | Solo se valida el solapamiento | No considera especialidades ni distancia | **Fuera del MVP** (B-09) |
| S-07 | El técnico tiene conexión cuando registra | Demo en línea; offline real diferido (ADR-0006) | Con offline real, las horas serían las de sincronización | **Proponer B-07** para la fase con backend Java |
| S-08 | La evidencia es homogénea y su obligatoriedad está clara | Checklist + ≥1 nota obligatorios; fotos recomendadas; `requiere_foto` no se valida | "Expediente completo" ambiguo | **Propuesta B-08:** foto obligatoria cuando el tipo la requiere; K1 usa la variante estricta (la industria lo confirma, §3.1) |
| S-09 | La conformidad del cliente se obtiene en el acto | Resultados `no_conforme` y `sin_firma`, y evento `cierre_sin_firma` con motivo | Bajo | Ya resuelto; la aprobación diferida queda para después del MVP (§3.1) |
| S-10 | Las recurrencias siguen una regla fija | RF-09 fuera del MVP | No se puede medir el cumplimiento preventivo | **Fuera del MVP** |
| S-11 | Toda OT nace igual (una solicitud del cliente) | No se registra el origen | No se distinguen fallas reportadas, hallazgos en visita y preventivas planificadas | **Proponer B-06 en esta entrega** (la industria lo confirma, §3.1) |
| S-12 | Si el sistema existe, los datos entran bien y a tiempo | Puertas de evidencia, `estado_esperado` e idempotencia; pero `motivo`, `notas` y `resumen` son texto libre | Notas tipo "todo ok" y motivos imposibles de agrupar | Controles de calidad (DATOS-07) y catálogos cortos (B-04, B-05) |
| S-13 | La fuente única reemplaza los canales paralelos (WhatsApp, llamadas, planillas) | No se puede medir en la demo | Adopción: si el sistema es más lento que WhatsApp, se sigue usando WhatsApp | Fuera del alcance de datos; se menciona como riesgo de adopción |
| S-14 | Hay historial previo para consultar | El historial empieza con el sistema (seed); no hay migración | Historiales cortos y muestras pequeñas | **Asumir**; los resultados se etiquetan como datos de demo |
| S-15 | Todos los trabajos son comparables | Tipos `CORRECTIVO` y `PREVENTIVO`, prioridad y criticidad | Promedios que mezclan inspecciones con reparaciones | Los indicadores se segmentan por tipo de servicio y prioridad |
| S-16 | Los técnicos ya registran con algún estándar (planillas) | El brief no lo describe y no hay empresa real que observar | Diseñar sin conocer el registro actual | Supuesto de diseño: el checklist por tipo de servicio define el estándar mínimo. La investigación confirma papel, WhatsApp y Excel como práctica habitual (§3.1) |
| S-17 | "El objetivo no es simplemente reemplazar las planillas" | — | Puede leerse como "conservar las planillas" | Aclaración: el objetivo va **más allá** de digitalizarlas (una fuente única de información); no pide mantenerlas en paralelo |

### 3.1 Qué hace la industria (investigación del estado del arte, 2026-12-21)

Reporte sobre 8 productos (Salesforce Field Service, Dynamics 365 Field Service, IBM Maximo, ServiceTitan, Jobber, UpKeep, MaintainX y Fieldwire), basado sobre todo en su documentación oficial. La verificación por muestreo está en `consolidacion-fuentes.md` §6.

| Supuesto | Qué hace la industria | ¿Confirma nuestro diseño? | Efecto |
|---|---|---|---|
| S-01 | La OT se asocia siempre a la sede, y al equipo solo cuando corresponde | ❌ Lo contradice | Propuesta 4 (equipo "Instalaciones generales") o equipo opcional como alternativa |
| S-03 | Al cerrar, el técnico elige el estado final del equipo (operativo, con observaciones, fuera de servicio) y se actualiza la ficha del equipo | ✅ Confirma B-02 | B-02 con esos tres valores |
| S-04 | Visita fallida: si se resuelve en el mismo ciclo, se reprograma; si cambia el alcance o falta un repuesto, se cierra la visita con su diagnóstico y se crea una OT de seguimiento vinculada a la original | ⚠️ En parte: existe `reprogramar` con nueva ejecución, pero no la OT de seguimiento | B-06 (`origen = seguimiento` y `ot_origen_id`) |
| S-05 | Un técnico líder con colaboradores (cuadrilla) | ✅ Ya resuelto con `es_dueno` | — |
| S-06 | Despacho por horario, especialidad, distancia y carga; en pymes, tablero visual y criterio del despachador | ✅ La asignación manual del MVP es razonable | B-09 sigue después del MVP |
| S-07 | Las apps móviles profesionales funcionan sin conexión | ⚠️ Confirma que importa; ADR-0006 lo difiere | Primer ítem después del MVP; B-07 cuando llegue |
| S-08 | El cierre se bloquea si falta evidencia obligatoria, que depende del tipo de servicio y la criticidad (fotos antes y después, mediciones, firma) | ✅ Confirma B-08 | B-08; nueva B-11 opcional |
| S-09 | Si no hay firmante autorizado, se registra quién recibe y el responsable aprueba después | ⚠️ En parte: existen `sin_firma`, `firmante_nombre` y `firmante_cargo`; falta la aprobación diferida | Aprobación diferida después del MVP |
| S-10 | Preventivos por calendario, uso o condición; el siguiente se calcula desde la fecha teórica o desde la real | — Fuera del MVP | Guardar para RF-09 |
| S-11 | Se registra el origen (solicitud del cliente, plan preventivo, hallazgo en visita, sensor) y la OT de seguimiento apunta a la original | ❌ Lo contradice: no se registra el origen | B-06 pasa a esta entrega |
| S-16 | Sin sistema, las pymes usan talonarios en papel, grupos de WhatsApp y planillas de Excel | ✅ Confirma el brief | Captura simple en el móvil |

---

## 4. Brechas priorizadas (entrada para DATOS-04)

| ID | Cambio propuesto al contrato | Responde a | Costo | Recomendación | A quién afecta |
|---|---|---|---|---|---|
| B-01 | `creado_en` en `OTResumen` | P1, D4, K6 | Bajo | **Esta entrega** (propuesta) | mock, backend Java |
| B-02 | `estado_operativo` (`operativo`, `con_observaciones`, `fuera_de_servicio`) y `ultimo_mantenimiento_at` en `EquipoRef`. El técnico declara el estado en la ejecución al completar el trabajo; `finalizar` lo copia al equipo; el admin puede corregirlo | P8, D6 | Bajo a medio | **Esta entrega** (propuesta) | mock, backend Java, `feat-ejecucion-conformidad`, `feat-admin-ots` |
| B-03 | `ejecuciones[]` resumidas en `OTDetalle` (`id`, `numero_ejecucion`, `iniciada_en`, `cerrada_en`) | P5, D1, K4 | Bajo | **Esta entrega** (propuesta) | mock, backend Java, `feat-admin-ots` |
| B-04 | `motivo_codigo` (catálogo corto) en `TransicionRequest`, con `motivo` como texto complementario | D3, K7 | Bajo | **Esta entrega** (propuesta) | mock, backend Java, `feat-admin-ots` |
| B-05 | `falla_modo`, `falla_causa`, `componente` y `accion` en `Ejecucion`, como catálogos cortos y opcionales (versión mínima de la idea de ISO 14224) | D6 | Medio (pantalla de ejecución) | **Preguntar**; sugerido post-MVP | `feat-ejecucion-conformidad` |
| B-06 | `origen` de la OT (`solicitud_cliente`, `preventivo`, `hallazgo_en_visita`, `seguimiento`, `interno`) y `ot_origen_id` (la OT nueva apunta a la original, como `ParentWorkOrderId` en Salesforce) en `OtCrearRequest` y `OTResumen`; `solicitado_por` opcional | P1, S-04, S-11, K4 | Bajo | **Esta entrega** (propuesta respaldada por la investigación) | mock, backend Java, `feat-admin-ots` |
| B-07 | `ocurrido_en_dispositivo`, solo informativo, en las transiciones (el servidor sigue sellando `ocurrido_en`) | P6, K3, K5 | Bajo en el contrato, medio en el backend | Fase con offline real | backend Java, `feat-offline-sync` |
| B-08 | Regla: exigir ≥1 foto para pasar a `pendiente_conformidad` cuando `requiere_foto = true`. Cambia la regla 4 del README y de `Decisiones-MVP.md` §3 ("fotos recomendadas") | P7, D5, K1 | Bajo | **Esta entrega** (propuesta) | mock, backend Java, `feat-ejecucion-conformidad` |
| B-09 | Especialidades por técnico; zona o coordenadas de la sede | D3 | Medio | Post-MVP | — |
| B-10 | Ventana y técnico anteriores en el historial de `reprogramar` y `mover_agenda` | P4, K7 | Bajo | Post-MVP (la investigación lo considera estándar; candidato si sobra tiempo) | backend Java |
| B-11 | `momento` de la foto (`antes`, `despues`, `otro`) en `Evidencia` | P7, S-08 | Bajo | Opcional | mock, backend Java, `feat-ejecucion-conformidad` |

---

## 5. Hallazgos en los datos de demo (`seed.json`), entrada para DATOS-06

1. **OT-2026-0002:** su ventana es "hoy", pero sus eventos (`iniciar_viaje`, `iniciar_trabajo`) tienen fecha fija (2026-12-10). Según `_meta.nota`, el mock solo pasa a "hoy" las fechas de la OT-2026-0001, así que cualquier otro día la OT muestra un viaje de días atrás para una ventana de hoy.
2. **OT-2026-0009:** está finalizada sin fotos, aunque su tipo tiene `requiere_foto = true`. Con la variante estricta del expediente, la única OT cerrada de la demo sale incompleta.
3. **Sin fecha de creación:** `ordenes_trabajo` no tiene `creado_en`, igual que el contrato (B-01).
4. **Formato distinto al del contrato:** `seed.json` usa `fecha` ("hoy"/"ayer"), `hora_inicio` y `hora_fin`; el contrato expone `ventana_inicio`/`ventana_fin` en UTC. La conversión depende del mock y conviene documentarla.
5. **Respuestas del checklist como texto:** los ítems booleanos guardan `resultado: "si"`. Hay que fijar los valores permitidos (por ejemplo `si`, `no`, `na`) para poder validarlos.
6. **Cobertura:** la Bomba hidráulica, la Caldera y la Sede Campestre no tienen OTs, y no hay casos de `reprogramada`, `cancelada`, `no_conforme` ni `sin_firma`. Sirven para probar historiales vacíos, pero faltan casos para el resto (DATOS-08). Los datos de prueba sintéticos (`docs/datos/datos-prueba/`) y el escenario de visita fallida (OT-2026-0010) cubren esos casos sin tocar `seed.json`.
7. **Orden de los hechos en la OT-2026-0009:** la conformidad se registra a las 20:35 UTC, 5 minutos después de que se cierra la ejecución (20:30). En el flujo de la demo, la conformidad se registra antes de pasar a `pendiente_conformidad` (`FieldFlow-MVP.md` §8, pasos 7 y 8). Lo detecta la revisión de integridad de DATOS-07.

---

## 6. Revisión

| Fecha | Quién | Resultado |
|---|---|---|
| 2026-12-21 | Analista de datos | Borrador 1 |
| 2026-12-21 | Analista de datos | Borrador 2: investigación del estado del arte (§3.1), B-06 a esta entrega y B-11 nueva |
| 2026-12-21 | Analista de datos | Borrador 3: sugerencia de agenda de solo lectura (D3), hallazgo 7 del seed y datos de prueba para la cobertura |
| | Product Engineer | Pendiente |
| | TL | Pendiente |
