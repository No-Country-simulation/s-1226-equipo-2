# Diccionario de indicadores (KPIs)

- **Tarea:** DATOS-03 (`openspec/changes/feat-datos/`)
- **Versión:** borrador 3 · 2026-12-21 (investigación del estado del arte y validación con datos de prueba) · pendiente de aprobación del equipo
- **Depende de:** `docs/datos/matriz-trazabilidad.md` (brechas `B-xx` y supuestos `S-xx`)
- **Línea base:** `python3 docs/datos/scripts/kpis_seed.py` sobre `contract/seed.json`. Fecha de referencia: el último momento registrado en el seed (2026-12-10 12:15 UTC).

> Con 3 OTs, la línea base solo demuestra que cada indicador **se puede calcular**. No dice nada del rendimiento de una operación real.

## En pocas palabras

Un **indicador** (o KPI) es una cifra que responde una pregunta de gestión, por ejemplo "¿qué parte de las reparaciones se resolvió en la primera visita?". Aquí hay ocho, de K1 a K8. Cada uno se calcula con campos del contrato, así que da lo mismo con el mock que con el backend Java, y su **línea base** (el valor de hoy) sale de un script, no de una planilla.

```mermaid
flowchart LR
    datos["Datos de las OTs<br/>seed.json, mock o datos de prueba"] --> kpis["kpis_seed.py<br/>K1 a K8"]
    datos --> hechos["hechos_ot.py<br/>una fila por OT"]
    kpis --> doc["Este documento<br/>línea base"]
    hechos --> tablero["tablero_datos.py"] --> vista["Tablero de indicadores<br/>(prototipo)"]
```

**Cómo leer una ficha:** *pregunta* (qué decisión ayuda a tomar), *fórmula*, *universo* (qué OTs entran), *exclusiones*, *origen* (de qué ruta de la API sale el dato), *responsable*, *meta* (la fija el equipo después de ver la línea base) y *limitación* (qué brecha la afecta).

**Según tu rol:**

- **Frontend:** K1 por OT es la base de la propuesta 7 (mostrar el expediente en el detalle del admin y en la ejecución del técnico). El cálculo ya existe en `kpis_seed.py` (`elementos_expediente`).
- **Backend:** la columna "Depende de" del resumen dice qué campos propuestos necesita cada indicador para dejar de ser aproximado.
- **IA:** estos indicadores son buenas etiquetas para aprender (por ejemplo, K4 dice si una reparación necesitó volver), pero las definiciones importan: la validación con datos de prueba muestra cuánto cambia K4 según cómo se cuente la vuelta.

## Reglas para todos los indicadores

1. **Cada indicador responde una pregunta de gestión.** Si su resultado no cambia ninguna decisión, no entra.
2. **Se calcula con campos del contrato** (`openapi.yaml` 0.2.1), para que funcione igual con el mock y con el backend Java.
3. **Sin metas inventadas.** Primero la línea base; la meta la fija el equipo. Excepción: K1 en las OTs de la demo (meta 100 %), porque es el criterio de éxito del reto.
4. **Segmentados** por tipo de servicio y prioridad (supuesto S-15): no se mezclan inspecciones con reparaciones.
5. **Duraciones con mediana y percentil 90**, no solo promedio: una intervención muy larga distorsiona la media.
6. **Fechas en UTC**; para agrupar por día se usa la hora de la sede (`SedeRef.zona_horaria`, por defecto `America/Bogota`).
7. **Universo y exclusiones explícitos.** Las OTs `cancelada` quedan fuera salvo que se diga lo contrario.

## Resumen

| ID | Indicador | Pregunta que responde | Calculable hoy | Depende de | Línea base (seed) |
|---|---|---|---|---|---|
| K1 | % de OTs con expediente completo | ¿Podemos reconstruir cada servicio cerrado sin buscar en otro lado? | Sí | B-03, B-08 | Estricta (propuesta) 0 % · MVP 100 % (1 OT) |
| K2 | % de OTs con ficha completa al asignar | ¿El técnico recibe todo lo que necesita antes de salir? | Sí | — | 100 % (3/3) |
| K3 | Cumplimiento de horario | ¿Empezamos dentro de la ventana acordada? | Sí (demo en línea) | B-07 con offline real | 100 % (2/2) |
| K4 | Arreglo a la primera visita | ¿Resolvemos sin volver? | Aproximado | B-01, B-03, B-05, B-06 | 100 % (1/1, en observación) |
| K5 | Desviación de duración | ¿Nuestras duraciones planificadas se parecen a las reales? | Sí | B-07 con offline real | −41,7 % (1 ejecución) |
| K6 | Antigüedad de OTs abiertas | ¿Qué OTs llevan demasiado tiempo sin cerrarse? | Aproximado | B-01 | 2 OTs en 0–1 días |
| K7 | Tasa de reprogramación y motivos | ¿Cuánto cambia la agenda y por qué? | La tasa sí; los motivos no | B-04 | 0 % (0/3) |
| K8 | Resultado de la conformidad | ¿Cómo queda el cliente al cierre? | Sí | — | 100 % con observaciones (1/1) |

---

## Fichas

### K1 · % de OTs con expediente completo (criterio de éxito)

- **Pregunta:** ¿podemos reconstruir cada servicio cerrado sin buscar en otro lado?
- **Fórmula:** OTs finalizadas con expediente completo ÷ OTs finalizadas × 100.
- **Universo:** OTs en `finalizada` en el período, incluidas las cerradas con `cierre_sin_firma`. Excluye `cancelada`.
- **Expediente completo, campo por campo:**

| # | Elemento | Campo del contrato | Regla |
|---|---|---|---|
| 1 | Cliente | `OTResumen.cliente.nombre` | No vacío |
| 2 | Ubicación | `OTResumen.sede.direccion` | No vacío |
| 3 | Equipo | `OTResumen.equipo.nombre` | No vacío. *No aplica* si la OT no tiene equipo (solo con la alternativa de equipo opcional, S-01) |
| 4 | Trabajo a realizar | `OTResumen.tipo_servicio`, `OTDetalle.descripcion` | Tipo presente y descripción no vacía |
| 5 | Técnico | `OTDetalle.asignaciones[]` | Al menos una con `es_dueno = true` |
| 6 | Historial | `OTDetalle.historial[]` | Incluye el evento de cierre (`finalizar` o `cierre_sin_firma`) |
| 7 | Checklist | `ultima_ejecucion.checklist[]` | Todos los ítems con `completado = true`. *No aplica* si el tipo de servicio no tiene plantilla |
| 8 | Notas | `ultima_ejecucion.notas` u `observaciones` | Al menos una no vacía |
| 9 | Conformidad | `ultima_ejecucion.conformidad` | Registrada; si `resultado` es `sin_firma` o `no_conforme`, con `comentario` |
| 10 | Firma | `conformidad.firma_url` | Obligatoria si `resultado` es `conforme` o `conforme_con_observaciones` y el tipo tiene `requiere_firma = true`; si no, *no aplica* |
| 11 | Fotos | `ultima_ejecucion.evidencias[]` | **Variante estricta:** ≥1 foto si `tipo_servicio.requiere_foto = true`; si no, *no aplica*. **Variante MVP:** no se exige (regla 4 del README: "fotos recomendadas"). |

Quién completa cada elemento, en el orden en que suele pasar:

```mermaid
flowchart TB
    subgraph alta["1 · Al crear y asignar la OT (admin)"]
        direction TB
        e1["1 Cliente"]
        e2["2 Ubicación"]
        e3["3 Equipo"]
        e4["4 Trabajo a realizar"]
        e5["5 Técnico"]
    end
    subgraph visita["2 · En la visita (técnico)"]
        direction TB
        e7["7 Checklist"]
        e8["8 Notas"]
        e11["11 Fotos"]
    end
    subgraph cliente["3 · Con el cliente"]
        direction TB
        e9["9 Conformidad"]
        e10["10 Firma"]
    end
    subgraph cierre["4 · Al cerrar (admin)"]
        direction TB
        e6["6 Historial con el cierre"]
    end
    alta --> visita --> cliente --> cierre --> fin(["Expediente completo"])
```

- **Nivel de detalle:** por OT; se agrega por período, tipo de servicio y técnico.
- **Origen:** `GET /ots?estado=finalizada` + `GET /ots/{ot_id}`.
- **Responsable:** analista de datos (cálculo); admin (cierre de la OT).
- **Meta:** 100 % en las OTs de la demo. Para una operación real, por definir tras la línea base.
- **Línea base:** variante MVP 1/1 = 100 %; variante estricta 0/1 = 0 %. A la OT-2026-0009 le faltan fotos.
- **Limitación:** solo se revisa la última ejecución hasta que exista B-03.
- **Salida por elemento:** el script marca cada elemento como *completo*, *pendiente* o *no aplica* (columna Regla). Así se lee en la práctica el criterio de éxito del reto: un elemento que no corresponde a la OT no la deja incompleta.
- **Vista del técnico (propuesta, no es un KPI):** los elementos 7 a 11 (checklist, notas, conformidad, firma y fotos) son los que completa el técnico. Con la misma regla, una OT en curso muestra su avance; en el seed, la OT-2026-0002 va 2 de 5 (le faltan conformidad, firma y fotos). Se puede mostrar en la pantalla de ejecución sin cambiar el contrato (`feat-ejecucion-conformidad`).
- **Variante propuesta: estricta** (decisión del analista del 2026-12-21, pendiente de aprobación del TL; B-08). La foto es obligatoria cuando el tipo de servicio la requiere, porque el brief insiste en la evidencia y el guion de la demo (`FieldFlow-MVP.md` §8, paso 6) ya contempla agregar 2 fotos. Consecuencia: hay que agregar fotos a la OT-2026-0009 del seed (DATOS-06); hasta entonces, la línea base es 0 %.

### K2 · % de OTs con ficha completa al asignar

- **Pregunta:** ¿el técnico recibe todo lo que necesita antes de salir?
- **Fórmula:** OTs asignadas con ficha completa ÷ OTs asignadas × 100.
- **Universo:** OTs con al menos un evento `asignar` en el período.
- **Ficha completa:** cliente con `contacto` o `telefono`; sede con `direccion` y `referencia`; equipo con `nombre` y `numero_serie`; tipo de servicio con plantilla de checklist; `descripcion` no vacía; `prioridad`; ventana (`ventana_inicio`, `ventana_fin`).
- **Origen:** `GET /ots/{ot_id}`.
- **Responsable:** admin (carga de la OT); analista (cálculo).
- **Meta:** por definir tras la línea base.
- **Línea base:** 3/3 = 100 %.
- **Limitación:** se evalúa con los datos actuales, no con una "foto" del momento de asignar. En el MVP los catálogos no cambian (vienen del seed), así que la diferencia es mínima; con catálogos editables habría que guardar ese estado.

### K3 · Cumplimiento de horario

- **Pregunta:** ¿los técnicos empiezan dentro de la ventana acordada con el cliente?
- **Fórmula:** OTs cuyo primer `iniciar_trabajo` posterior al último cambio de agenda (`asignar`, `mover_agenda`, `reprogramar` o `confirmar_agenda`) ocurre entre `ventana_inicio` y `ventana_fin` ÷ OTs con ese inicio × 100.
- **Tolerancia:** parámetro a acordar (hoy 0 minutos). Empezar antes de la ventana también cuenta como desvío.
- **Universo:** OTs con un `iniciar_trabajo` en su ventana vigente. Si la OT se reprogramó después de empezar, la visita anterior no cuenta: medirla necesita B-10.
- **Origen:** `OTDetalle.historial` + `OTDetalle.asignaciones`.
- **Responsable:** admin (planificación); analista (cálculo).
- **Meta:** por definir tras la línea base.
- **Línea base:** 2/2 = 100 %. OT-2026-0002 empezó 15 minutos después del inicio de su ventana; OT-2026-0009, 20 minutos después.
- **Limitaciones:** el API solo expone la ventana actual, no las anteriores (B-10). Con offline real, `ocurrido_en` sería la hora de sincronización (B-07). En el seed, el resultado de la OT-2026-0002 solo es válido si el mock usa `fecha_base` para "hoy" (ver matriz, §5.1).

### K4 · Arreglo a la primera visita

- **Pregunta:** ¿resolvemos en la primera visita o tenemos que volver?
- **Fórmula:** OTs correctivas finalizadas sin segunda visita ÷ OTs correctivas finalizadas × 100.
- **"Sin segunda visita":** una sola ejecución; sin `rechazo_conformidad`; sin `reprogramar` después de `iniciar_trabajo`; y sin otra OT correctiva del mismo equipo creada en los 30 días siguientes al cierre. Con B-06, además, ninguna OT de seguimiento (`origen = seguimiento`) con `ot_origen_id` igual a esta OT.
- **Universo:** `tipo_servicio.codigo = CORRECTIVO` en `finalizada`. Excluye preventivas y canceladas. Las OTs cerradas hace menos de 30 días se marcan "en observación". Con B-06, las OTs de seguimiento no entran al universo: se miden en la OT original.
- **Origen:** `OTDetalle.historial`, ejecuciones de la OT (B-03), `GET /ots` por equipo y, con B-06, `origen` y `ot_origen_id`.
- **Responsable:** analista (cálculo); técnico y admin (calidad del cierre).
- **Meta:** por definir tras la línea base. Como referencia externa, Aquant sitúa la media del sector en 77 % (benchmark 2026) y mide a 30 días.
- **Línea base:** 1/1 = 100 % (OT-2026-0009, en observación).
- **Ejemplo de por qué faltan datos:** la OT-2026-0001 es otra correctiva del mismo Ascensor principal. Con su **fecha de asignación** (8-dic, antes del cierre de la OT-2026-0009 el 9-dic) no cuenta como vuelta; con su **fecha de ventana** (10-dic) sí, y el resultado caería a 0 %. Para decidirlo bien hacen falta la fecha de creación (B-01) y saber si es la misma falla (B-05): "se detiene entre pisos" no es la misma falla que "puerta del ascensor".
- **Con B-06 se mide mejor:** la OT de seguimiento vinculada a la original cuenta directamente como vuelta, sin depender de fechas ni de la ventana de 30 días. Una OT con `origen = hallazgo_en_visita` no cuenta, porque es otro problema encontrado en la visita. Es el patrón de los productos del mercado (por ejemplo, `ParentWorkOrderId` en Salesforce). El script ya usa estos campos si existen; si `ot_origen_id` llega sin `origen`, la OT se toma como seguimiento.

Cómo se decide si una correctiva se arregló a la primera:

```mermaid
flowchart TD
    a["OT correctiva finalizada<br/>(un seguimiento se cuenta en la OT original)"] --> b{"¿Tuvo más de una ejecución, un rechazo<br/>o una reprogramación después de empezar?"}
    b -- "sí" --> v["Vuelta: no se arregló a la primera"]
    b -- "no" --> c{"¿Los datos tienen B-06?"}
    c -- "sí" --> d{"¿Alguna OT de seguimiento<br/>apunta a esta?"}
    d -- "sí" --> v
    d -- "no" --> p["Arreglo a la primera visita"]
    c -- "no" --> e{"¿Otra correctiva del mismo equipo<br/>creada en los 30 días siguientes al cierre?"}
    e -- "sí" --> v
    e -- "no" --> p
```

### K5 · Desviación de duración

- **Pregunta:** ¿las duraciones que planificamos se parecen a las reales?
- **Fórmula por ejecución:** (duración real − duración planificada) ÷ duración planificada × 100. Duración real = `cerrada_en − iniciada_en`; planificada = `OTDetalle.duracion_min` (si falta, `tipo_servicio.duracion_estimada_min`).
- **Se reporta:** mediana y percentil 90 por tipo de servicio.
- **Universo:** visitas completas: ejecuciones abiertas con `iniciar_trabajo` y cerradas con `completar_trabajo`. Se excluyen las interrumpidas (`reprogramar` o `cancelar`) y los retrabajos, porque `rechazo_conformidad` abre la ejecución al rechazar y su duración mezcla espera y trabajo.
- **Origen:** `GET /ots/{ot_id}` (`ultima_ejecucion`, `duracion_min`).
- **Responsable:** admin (planificación); analista (cálculo).
- **Meta:** por definir tras la línea base.
- **Línea base:** CORRECTIVO, 1 ejecución: 70 minutos reales frente a 120 planificados = −41,7 %.
- **Limitación:** con offline real, B-07.

### K6 · Antigüedad de OTs abiertas

- **Pregunta:** ¿qué OTs llevan demasiado tiempo sin cerrarse?
- **Fórmula:** fecha de referencia − fecha de creación, para OTs en `pendiente`, `asignada`, `reprogramada`, `en_camino`, `en_ejecucion` o `pendiente_conformidad`.
- **Tramos:** 0–1, 2–3, 4–7 y más de 7 días (ajustables).
- **Origen:** `GET /ots` + `creado_en` (B-01). El script usa `creado_en` si existe.
- **Responsable:** admin (seguimiento); analista (cálculo).
- **Meta:** por definir tras la línea base.
- **Línea base:** 2 OTs abiertas, ambas en el tramo 0–1 días (1,9 días desde su asignación).
- **Limitación:** sin `creado_en` se usa el primer evento del historial, que no existe para una OT `pendiente` sin asignar.

### K7 · Tasa de reprogramación y motivos

- **Pregunta:** ¿cuánto cambia la agenda y por qué?
- **Fórmula:** OTs con al menos un `reprogramar` ÷ OTs con al menos un `asignar` × 100, más un Pareto de motivos.
- **Origen:** `OTDetalle.historial` (`evento`, `motivo`).
- **Responsable:** admin; analista (cálculo).
- **Meta:** por definir tras la línea base.
- **Línea base:** 0/3 = 0 %. El seed no tiene reprogramaciones (agregarlas en DATOS-08).
- **Limitación:** `motivo` es texto libre; para el Pareto hace falta B-04 (o clasificar a mano). El script agrupa por `motivo_codigo` si existe y separa el momento: antes de viajar, sin acceso o visita fallida.

### K8 · Resultado de la conformidad

- **Pregunta:** ¿cómo queda el cliente al cierre?
- **Fórmula:** distribución de `Conformidad.resultado` (`conforme`, `conforme_con_observaciones`, `no_conforme`, `sin_firma`) en las OTs finalizadas.
- **Lectura:** mucho `sin_firma` señala un problema de evidencia; mucho `no_conforme`, un problema de calidad del trabajo.
- **Origen:** `GET /ots/{ot_id}` (`ultima_ejecucion.conformidad`).
- **Responsable:** técnico (registro); analista (cálculo).
- **Meta:** por definir tras la línea base.
- **Línea base:** 1/1 `conforme_con_observaciones`.

## Validación con datos de prueba (DATOS-08)

Los indicadores se probaron sobre 140 OTs sintéticas (`docs/datos/scripts/generar_datos_prueba.py`, semilla 20261210), en dos versiones con los mismos hechos: con el contrato actual (0.2.1) y con los campos propuestos. **Los valores salen de los parámetros del generador**: sirven para comparar métodos, no para describir una operación real.

| Indicador | Contrato actual | Con los campos propuestos | Qué muestra |
|---|---|---|---|
| K1 expediente completo | Estricta 80,0 % (96/120) · MVP 100 % | Igual | La foto es lo único que falta; dos técnicos concentran 19 de las 24 OTs sin foto |
| K3 inicio dentro de la ventana | 91,1 % (113/124) | Igual | — |
| K4 arreglo a la primera visita | 41,9 % (18/43), con la regla de 30 días | 78,6 % (33/42), con el vínculo de B-06 | Sobre las mismas 42 OTs, la regla marca 25 vueltas y 16 son otro problema del mismo equipo o un hallazgo de una preventiva |
| K5 correctivas | Mediana −1,9 %, p90 +50,0 % (46 visitas) | Igual | Se excluyen 13 visitas interrumpidas y 8 retrabajos |
| K6 OTs abiertas | 2 OTs pendientes sin fecha; las demás parecen más nuevas | Todas con fecha (B-01) | El tramo de 4–7 días pasa de 4 a 7 OTs |
| K7 reprogramación | 16,8 % (23/137); 17 redacciones distintas del motivo | Los mismos motivos en 6 códigos (B-04) | 13 de las 27 reprogramaciones son visitas fallidas |
| K8 sin firma | 10,8 % (13/120) | Igual | — |
| Estado de los equipos (P8) | Sin dato | 28 operativos, 9 con observaciones, 2 fuera de servicio (B-02) | La pregunta 8 del brief solo se responde con B-02 |

Probar con datos más variados corrigió dos definiciones, sin cambiar la línea base del seed:

- **K3:** una OT reprogramada después de empezar tiene varios inicios; se compara con la ventana vigente el primero posterior al último cambio de agenda.
- **K5:** solo cuentan las visitas completas (`iniciar_trabajo` → `completar_trabajo`). La ejecución que abre `rechazo_conformidad` empieza cuando el admin rechaza, no cuando el técnico vuelve, así que su duración mezcla espera y trabajo.

---

## Indicadores candidatos para después del MVP

Vienen de las ideas del analista y de la revisión de las cuatro IAs (ver `docs/datos/consolidacion-fuentes.md`). Ninguno se calcula hoy porque faltan datos; los dos últimos se vuelven calculables si se aprueban B-06 y B-02.

| Candidato | Origen de la idea | Qué falta para medirlo bien |
|---|---|---|
| Cumplimiento preventivo (realizado dentro del plazo) | IA 3; SMRP y EN 15341 | Recurrencias (RF-09) y fecha prevista |
| Fallas detectadas en preventivos y corregidas antes de fallar | Analista (reformulado por IA 3) | Origen de la OT (B-06), códigos de falla (B-05) y vínculo entre la preventiva y la correctiva que generó |
| Uso del historial al planificar | Analista (reformulado por IA 1 e IA 3) | Registrar consultas al historial y vincularlas con la planificación. Empezar por "% de equipos con historial suficiente" |
| Consultas de evidencia útiles | Analista (reformulado por IA 1 e IA 3) | Eventos de consulta con su propósito (plan de medición, DATOS-05) |
| Asignaciones propuestas por el sistema frente a las manuales | Analista | Hoy no hay propuestas automáticas; habría que registrar el origen de cada asignación |
| Tiempo de reparación desglosado (traslado, espera, diagnóstico, reparación) | IA 4 | El traslado ya se puede calcular (`iniciar_viaje` → `iniciar_trabajo`); la espera de repuestos y el diagnóstico no se registran |
| Tiempo efectivo de trabajo ("wrench time") | IA 4 | Registro de tiempos por actividad; fuera del alcance |
| OTs generadas por hallazgos en visita | Investigación del estado del arte | Calculable si se aprueba B-06 (`origen = hallazgo_en_visita` y `ot_origen_id`) |
| % de equipos operativos después de la intervención | Investigación del estado del arte | Calculable si se aprueba B-02 (`estado_operativo`) |

## Referencias

- SMRP, *Best Practices*: métricas de gestión del trabajo (cumplimiento del programa, antigüedad y tiempo de ciclo de las OTs) y MTTR.
- EN 15341:2019+A1:2022: indicadores clave de mantenimiento.
- EN 13306:2017: terminología de mantenimiento.
- Aquant, *Field Service Benchmark Report 2026*: arreglo a la primera visita, media del sector y medición a 30 días.
