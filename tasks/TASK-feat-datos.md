# Tarea: feat-datos (Asignable)

## Asignado a
- Rol: Analista de datos
- Nombre/handle: ____________________
- Fecha inicio: ____________________
- Fecha objetivo: ___________________

## Objetivo
Asegurar que FieldFlow genere datos confiables y que el equipo pueda demostrar **con números** que el sistema cumple el criterio de éxito del reto: que cualquier Orden de Trabajo (OT) tenga toda su información en un solo lugar (cliente, ubicación, equipo, técnico, estado, checklist, fotos, notas, conformidad e historial).

## Change OpenSpec
- `openspec/changes/feat-datos/` (creado en DATOS-01; `openspec validate feat-datos --strict` pasa)
  - `proposal.md`, `design.md`, `tasks.md`
  - `specs/datos/spec.md`

## Referencias obligatorias
- Brief del reto FieldFlow (No Country): criterio de éxito y dolores del negocio.
- `docs/adr/0006-backend-java-demo-mock.md` (acuerdo vigente: backend Java y demo con `mock`).
- `README.md` (secciones "Trabajo en equipo con OpenSpec" y "Estado de la entrega").
- `Decisiones-MVP.md` (§3 Reglas de negocio, §5 Pendiente fuera del MVP). Su §2.2 describe Supabase y quedó reemplazada por ADR-0006.
- `contract/openapi.yaml` (fuente de verdad) y `contract/seed.json` (datos de la demo). `contract/schema.sql` y `contract/seed.sql` solo como referencia.
- `openspec/changes/mvp-v1/` (contexto global).
- `docs/datos/` (matriz, métricas, consolidación de fuentes y script de línea base).

## Dependencias
- El contrato (`contract/openapi.yaml`) es la fuente de verdad: todo campo nuevo entra por PR al contrato, con su reflejo en `seed.json` y en el mock; nunca directo en el código.
- `feat-foundations`: adaptador `mock` (DATOS-06, DATOS-09, DATOS-10).
- Backend Java: paridad de campos al integrar `API_MODE=remote`; base de datos para análisis por confirmar (DATOS-11, DATOS-13).
- `feat-offline-sync`: en la demo la sincronización es simulada; el offline real está diferido (DATOS-05).

## Alcance (resumen)
- Definir qué se mide: preguntas del cliente → datos → indicadores.
- Proponer los campos que faltan para responder al brief.
- Cuidar la calidad de los datos de demo y de prueba.
- Calcular de forma reproducible el expediente de la OT y los indicadores (script o función sobre el mock; vistas SQL solo si el backend Java tiene base de datos).
- Analizar el flujo real de las OTs y presentar los resultados en la demo.

## Fuera de alcance
- Modelos predictivos, agentes o inteligencia artificial (incluidos LangGraph y GraphRAG).
- Data warehouse externo o herramientas pagas.
- Recurrencias y mantenimiento preventivo programado (RF-09).
- GPS, códigos QR, firma digital certificada e integración con ERP.
- Entrevistas o auditoría de una empresa real (el reto es una simulación).
- Cambiar reglas de negocio sin pasar por el contrato.
- Tableros dentro de la app: `feat-admin-ots` los deja fuera. Solo si el equipo lo acuerda (ver DATOS-13).

---

## Backlog de tareas

Cada bloque `DATOS-xx` se puede pegar como un issue/ticket independiente.

**Leyenda**
- **Prioridad:** Alta = hay que hacerla pronto (bloquea a otros o al criterio de éxito) · Media = necesaria, pero puede esperar · A negociar = fuera del MVP, solo si el equipo lo acuerda.
- **Tamaño:** S = hasta 1 día · M = 2 a 3 días · L = 4 a 5 días.
- **Etapa:** la del plan de `Decisiones-MVP.md` §6, ajustada por ADR-0006: 1 = arranque · 2 = detalle, ejecución y conformidad · 3 = sincronización visible (simulada) y pulido · 4 = admin, demo e integración con Java si llega.

---

### DATOS-01 · Acordar el alcance del trabajo de datos
- **Qué:** Crear el change `openspec/changes/feat-datos/` (propuesta, diseño y tareas) y revisarlo con el equipo.
- **Para qué:** El reto no trae un rol de datos. Así el trabajo de datos tiene dueño, alcance y revisión como cualquier otra feature.
- **Prioridad:** Alta · **Etapa:** 1 · **Tamaño:** S
- **Depende de:** — · **Trabaja con:** TL y todo el equipo
- **Listo cuando:**
  - [x] Existe `openspec/changes/feat-datos/` con `proposal.md`, `design.md` y `tasks.md`.
  - [x] `openspec validate feat-datos --strict` pasa.
  - [ ] El equipo aprobó el alcance y respondió las preguntas abiertas de `design.md`.

### DATOS-02 · Mapear las preguntas del cliente a los datos del sistema
- **Qué:** Una tabla que cruza cada pregunta y cada dolor del brief con los campos del contrato que los responden, marca lo que falta y lista los supuestos que el brief da por hechos.
- **Para qué:** Saber desde el inicio si el sistema podrá responder lo que pide el cliente. Ejemplo: hoy no hay ningún campo para el "estado actual del equipo".
- **Prioridad:** Alta · **Etapa:** 1 · **Tamaño:** S
- **Depende de:** — · **Trabaja con:** Product Engineer
- **Listo cuando:**
  - [x] Cada pregunta y cada dolor del brief tiene campos asignados o una brecha marcada.
  - [x] Está documentado en `docs/datos/matriz-trazabilidad.md`, con supuestos (S-01 a S-17) y brechas priorizadas (B-01 a B-11; la B-11 es opcional).
  - [ ] El equipo lo revisó.

### DATOS-03 · Definir los indicadores (KPIs) y cómo se calculan
- **Qué:** Un diccionario de 8 indicadores con la pregunta que responde cada uno, fórmula sobre campos del contrato, universo, exclusiones, origen, responsable, estado de la meta y línea base:
  - % de OTs con **expediente completo** (el criterio de éxito convertido en número).
  - % de OTs con **ficha completa al asignar** (el técnico tiene todo lo que necesita).
  - **Cumplimiento de horario**: el técnico empieza dentro de la ventana acordada.
  - **Arreglo a la primera visita**: OTs resueltas sin volver ni rehacer el trabajo.
  - **Desviación de duración**: real vs. planificada.
  - **Antigüedad de OTs abiertas**.
  - **Reprogramaciones** y sus motivos.
  - **Resultado de la conformidad** del cliente.
- **Para qué:** Que todos midan lo mismo, de la misma forma, y que la demo muestre resultados con números y no solo pantallas.
- **Prioridad:** Alta · **Etapa:** 1 · **Tamaño:** M
- **Depende de:** DATOS-02 · **Trabaja con:** Product Engineer
- **Listo cuando:**
  - [x] `docs/datos/metricas.md` tiene la ficha completa de cada indicador.
  - [x] El "expediente completo" está definido campo por campo, en dos variantes (estricta y MVP).
  - [x] La línea base se calcula con `docs/datos/scripts/kpis_seed.py`.
  - [ ] El equipo aprobó la variante estricta del expediente (propuesta) y la lista de indicadores.

### DATOS-04 · Proponer los campos que faltan en el contrato
- **Qué:** Un PR a `contract/openapi.yaml` (más `seed.json` y el mock) con las brechas de prioridad MVP de la matriz:
  - **B-01** Fecha de creación de la OT (`creado_en`).
  - **B-02** Estado actual del equipo (operativo / con observaciones / fuera de servicio) y fecha del último mantenimiento.
  - **B-03** Lista de todas las ejecuciones de la OT, no solo la última.
  - **B-04** Motivo de reprogramación o cancelación como lista, más un texto opcional.
  - **B-06** Origen de la OT (solicitud del cliente, preventivo, hallazgo en visita, seguimiento o interno) y OT de origen, para vincular una OT de seguimiento con la original.
  - **B-08** Foto obligatoria para cerrar cuando el tipo de servicio la requiere (cambia la regla 4 del README y de `Decisiones-MVP.md` §3).
  - El técnico declara el estado del equipo al completar el trabajo; el admin puede corregirlo (parte de B-02).
  - Opcionales o a decidir: **B-11** tipo de foto (antes o después), **B-05** falla, causa, componente y acción.
- **Para qué:** Agregar campos ahora es barato. Cuando las pantallas y el backend Java estén hechos, cada campo nuevo cuesta mucho más.
- **Prioridad:** Alta · **Etapa:** 1 · **Tamaño:** M
- **Depende de:** DATOS-02 · **Trabaja con:** Full Stack e integrante del backend Java
- **Listo cuando:**
  - [ ] Hay un PR abierto con la justificación de cada campo.
  - [ ] Cada campo quedó aceptado, postergado o descartado, con la decisión registrada en la matriz.
  - [ ] Si se aceptan campos, `seed.json` y el mock están actualizados en el mismo PR.

### DATOS-05 · Definir qué acciones de uso medir en la app
- **Qué:** La lista de eventos a registrar: nombre, cuándo ocurre y qué datos lleva, con una sola convención de nombres. En la demo la sincronización es simulada, así que el foco está en dejar definidos los eventos para cuando exista offline real: sincronizaciones fallidas, conflictos (409), tareas en cola y tiempo para completar el checklist.
- **Para qué:** Saber si la app funciona de verdad en campo, no solo si guarda datos.
- **Prioridad:** Media · **Etapa:** 2 · **Tamaño:** S
- **Depende de:** DATOS-03 · **Trabaja con:** Full Stack y Mobile Developer
- **Listo cuando:**
  - [ ] Cada `openspec/changes/feat-*/design.md` tiene su sección "Medición".
  - [ ] La convención de nombres está acordada y documentada.
  - [ ] Los eventos de sincronización están definidos junto con `feat-offline-sync`.

### DATOS-06 · Corregir los datos de demo (`seed.json`)
- **Qué:** Arreglar los problemas de `seed.json` que encontró la matriz (§5): la OT-2026-0002 tiene ventana "hoy" pero eventos con fecha fija; la OT-2026-0009 está cerrada sin fotos aunque su tipo las requiere; los ítems booleanos del checklist no tienen valores permitidos. `seed.sql` se actualiza solo como referencia.
- **Para qué:** Que la demo no muestre datos imposibles y que el expediente completo dé el resultado esperado.
- **Prioridad:** Alta · **Etapa:** 1 · **Tamaño:** S
- **Depende de:** — · **Trabaja con:** Full Stack (`feat-foundations`)
- **Listo cuando:**
  - [ ] Las fechas de todas las OTs y sus eventos son coherentes, sin importar el día en que arranque el mock.
  - [ ] La OT-2026-0009 tiene fotos (necesario con la variante estricta del expediente, que es la propuesta).
  - [ ] `kpis_seed.py` no muestra advertencias.

### DATOS-07 · Crear controles automáticos de calidad de datos
- **Qué:** Reglas que revisan `seed.json` y el estado del mock y avisan si algo está mal: campos vacíos que no deberían estarlo, duplicados, valores fuera de la lista permitida, fechas en orden imposible y OTs cerradas sin la evidencia mínima.
- **Para qué:** Detectar datos malos antes de que lleguen a la demo o a un tablero.
- **Prioridad:** Alta · **Etapa:** 2 · **Tamaño:** M
- **Depende de:** DATOS-06 · **Trabaja con:** Full Stack (tests del mock, `mvp-v1` tarea 10.1)
- **Listo cuando:**
  - [ ] Las reglas están en un script o en los tests del mock, cada una explicada.
  - [ ] Corren con un solo comando documentado (y en CI cuando exista) y pasan con el seed corregido.
  - [ ] Cubren como mínimo: evidencia mínima en OTs cerradas, orden de las fechas y valores fuera de catálogo.
- **Avance (2026-12-21):** `docs/datos/scripts/controles_integridad.py` revisa transiciones, motivos obligatorios, orden de los hechos, ejecuciones y solapamiento de agenda, y sale con código 1 si hay problemas. En el seed actual encontró la conformidad de la OT-2026-0009 registrada después de cerrar la ejecución (matriz, §5, hallazgo 7). Faltan los valores fuera de catálogo y la evidencia mínima.

### DATOS-08 · Generar datos de prueba realistas
- **Qué:** Un script que crea un archivo con el mismo formato que `seed.json` y unas 200 OTs en 60 días, respetando las reglas del flujo: estados permitidos, duraciones, reprogramaciones, rechazos y conformidades sin firma.
- **Para qué:** Probar la app con volumen y que los indicadores de la demo tengan sentido (con 3 OTs no dicen nada).
- **Prioridad:** Media · **Etapa:** 2 · **Tamaño:** M
- **Depende de:** DATOS-06, DATOS-07 · **Trabaja con:** Full Stack
- **Listo cuando:**
  - [x] El script es reproducible: da el mismo resultado cada vez (`docs/datos/scripts/generar_datos_prueba.py`, semilla 20261210).
  - [ ] Los datos pasan todos los controles de DATOS-07 (pasan los de integridad; faltan los de catálogo).
  - [x] Hay OTs en todos los estados y de todos los tipos de servicio, y el archivo está etiquetado como sintético.
  - [x] Incluye visitas fallidas (reprogramación y segunda ejecución) y, en la versión con propuestas, OTs de seguimiento y por hallazgo vinculadas a su OT original.
- **Avance (2026-12-21):** 140 OTs en 12 semanas, en dos versiones con los mismos hechos: contrato actual y con los campos propuestos (B-01, B-02, B-04, B-06, B-11). Defectos sembrados a propósito para probar DATOS-07. Resultados en `metricas.md`, "Validación con datos de prueba".

### DATOS-09 · Calcular el "expediente de la OT"
- **Qué:** Una función o script que, para cualquier OT, responde las 8 preguntas del brief: qué cliente la pidió, dónde está el equipo, qué trabajo había que hacer, qué técnico fue asignado, qué se hizo, cuándo, qué evidencia hay y cuál es el estado actual del equipo. Usa `GET /ots/{ot_id}` del mock; si el backend Java tiene base de datos, se agrega una vista SQL equivalente.
- **Para qué:** Es el criterio de éxito del reto convertido en consulta: prueba que todo está en un solo lugar.
- **Prioridad:** Alta · **Etapa:** 2 · **Tamaño:** S
- **Depende de:** DATOS-03 · **Trabaja con:** Full Stack
- **Listo cuando:**
  - [ ] Responde las 8 preguntas para cualquier OT (o indica qué brecha lo impide).
  - [ ] Indica qué le falta a cada expediente (completo, pendiente o no aplica, con la misma regla que `elementos_expediente` en `docs/datos/scripts/kpis_seed.py`).
  - [ ] Se probó con el seed y con los datos de prueba.

### DATOS-10 · Calcular los tiempos de cada OT
- **Qué:** Una fila por OT con la fecha de cada cambio de estado y los tiempos entre ellos: espera, viaje, trabajo y cierre. Misma estrategia que DATOS-09 (mock primero; SQL si hay base de datos).
- **Para qué:** Es la base de casi todos los indicadores: duración, cumplimiento de horario y esperas.
- **Prioridad:** Media · **Etapa:** 3 · **Tamaño:** M
- **Depende de:** DATOS-03, DATOS-04 · **Trabaja con:** Full Stack
- **Listo cuando:**
  - [x] Hay una fila por OT con la fecha de cada estado y sus duraciones (`docs/datos/scripts/hechos_ot.py`).
  - [x] Todos los indicadores de DATOS-03 se calculan desde código guardado en Git, no a mano.
  - [ ] Los resultados se verificaron a mano con 3 OTs.
- **Avance (2026-12-21):** la tabla de hechos usa las mismas reglas que `kpis_seed.py` y sus cifras coinciden con las del script sobre los datos de prueba. Falta repetirla sobre el mock (o en SQL si el backend Java tiene base de datos).

### DATOS-11 · Configurar acceso de solo lectura para análisis
- **Qué:** Si el backend Java usa una base de datos, un esquema separado (`analytics`) con vistas y un usuario que solo puede leer.
- **Para qué:** Analizar y conectar tableros sin riesgo de modificar datos ni exponer datos personales.
- **Prioridad:** A negociar · **Etapa:** 4 · **Tamaño:** S
- **Depende de:** DATOS-09, DATOS-10 y de que el backend Java exponga una base de datos · **Trabaja con:** integrante del backend Java
- **Listo cuando:**
  - [ ] El usuario de solo lectura ve datos. Ojo: si se reutiliza `schema.sql`, sus reglas de seguridad por fila (RLS) le devuelven 0 filas sin dar error.
  - [ ] El esquema `analytics` no queda expuesto por la API pública.
  - [ ] Las vistas no muestran nombres ni teléfonos.

### DATOS-12 · Analizar el recorrido real de las OTs
- **Qué:** Reconstruir el camino que siguió cada OT a partir de su historial (process mining) para encontrar retrabajos, esperas y desvíos del flujo diseñado.
- **Para qué:** Mostrar con evidencia dónde se traba la operación y qué conviene mejorar.
- **Prioridad:** Media · **Etapa:** 3 · **Tamaño:** M
- **Depende de:** DATOS-08 · **Trabaja con:** Product Engineer
- **Listo cuando:**
  - [ ] Hay un notebook reproducible con el mapa del proceso.
  - [ ] Hay al menos 3 hallazgos, cada uno con una propuesta de mejora (aclarando que salen de datos sintéticos).

### DATOS-13 · Tableros operativo y de gestión
- **Qué:** Dos vistas de resultados:
  - **Operativa**, de uso diario para el admin: OTs atrasadas, OTs en riesgo de pasarse de horario y tareas en cola.
  - **De gestión**, semanal: los indicadores de DATOS-03.
- **Para qué:** Que el admin vea la operación de un vistazo y que la demo muestre resultados.
- **Prioridad:** A negociar (fuera del MVP según `Decisiones-MVP.md` §5 y `feat-admin-ots`) · **Etapa:** 4 · **Tamaño:** L
- **Depende de:** DATOS-10 · **Trabaja con:** Product Engineer
- **Opciones:** con el mock no hay base de datos a la que conectar una herramienta de BI, así que lo viable es un reporte estático o un notebook. Metabase o Looker Studio (el reto incluye la disciplina No Code) solo si el backend Java tiene base de datos (DATOS-11).
- **Listo cuando:**
  - [ ] Cada vista tiene como máximo 7 elementos, y cada cifra va con su meta o su histórico.
  - [x] Los números salen del mismo cálculo que DATOS-10.
  - [ ] El equipo lo validó antes de la demo.
- **Avance (2026-12-21):** prototipo de la vista de gestión fuera de la app, sobre los datos de prueba (`docs/datos/scripts/tablero_datos.py` y `docs/datos/tablero/`). No necesita la base de datos del backend Java. Sirve de evidencia para la contrapropuesta 7 de `design.md`.

### DATOS-14 · Revisar privacidad y datos personales
- **Qué:**
  - Inventario de los datos personales que guarda el sistema: contactos con teléfono y email, nombre, cargo y firma de quien da la conformidad, fotos y desempeño de los técnicos.
  - Recomendaciones según la Ley 1581 de 2012 de Colombia, porque los datos de la operación son de Bogotá.
- **Para qué:** No exponer datos personales en la app, en los análisis ni en el repositorio.
- **Prioridad:** Alta para el issue de seguridad, Media para lo demás · **Etapa:** 1 · **Tamaño:** S
- **Depende de:** — · **Trabaja con:** Full Stack
- **Listo cuando:**
  - [ ] El inventario está documentado: qué dato es, dónde está y quién lo ve.
  - [ ] Hay un issue abierto por las contraseñas de demo publicadas en el repo (cambiarlas antes de desplegar).
  - [ ] Se dejó una nota para el backend Java: la regla de Storage `evidencias_select` de `schema.sql` deja leer todas las fotos y firmas a cualquier usuario autenticado; no copiarla tal cual.
  - [ ] Hay una propuesta de cuánto tiempo guardar los datos y de qué ocultar en los análisis.

### DATOS-15 · Presentar los resultados de datos en la demo
- **Qué:** Una sección de la demo con tres partes:
  - El criterio de éxito en números (% de OTs con expediente completo).
  - Un expediente de ejemplo, de punta a punta.
  - 2 o 3 hallazgos del análisis, aclarando qué viene de datos sintéticos.
- **Para qué:** Que el jurado vea no solo que la app funciona, sino que resuelve el problema del cliente.
- **Prioridad:** Media · **Etapa:** 4 · **Tamaño:** S
- **Depende de:** DATOS-09, DATOS-10, DATOS-12 · **Trabaja con:** todo el equipo
- **Listo cuando:**
  - [ ] Hay de 3 a 5 slides o una sección del guion de la demo.
  - [ ] Los números se verificaron contra el cálculo de DATOS-10.
  - [ ] El equipo la ensayó.
- **Avance (2026-12-21):** propuesta de escenario con una visita fallida (`docs/datos/demo-visita-fallida.md`): después de la demo, K4 baja de 100 % a 50 % y K7 muestra la visita fallida. Pendiente de la decisión del equipo (pregunta abierta 3).

---

## Orden sugerido por etapa
| Etapa | Tareas |
|---|---|
| 1 (arranque) | DATOS-01, 02, 03 (borradores listos), 04, 06, 14 |
| 2 | DATOS-05, 07, 08, 09 |
| 3 | DATOS-10, 12 |
| 4 (admin, demo e integración Java) | DATOS-11, 13, 15 |

## Entregables esperados
- `openspec/changes/feat-datos/` (propuesta, diseño, tareas y spec).
- `docs/datos/matriz-trazabilidad.md`, `docs/datos/metricas.md` y `docs/datos/consolidacion-fuentes.md`.
- `docs/datos/scripts/kpis_seed.py` (línea base reproducible).
- PR al contrato con los campos nuevos.
- `seed.json` corregido, controles de calidad y generador de datos de prueba.
- Cálculo del expediente y de los tiempos de cada OT.
- Notebook de análisis, sección de demo y, si se acuerda, tableros.

## Definición de hecho (DoD)
- [ ] Las tareas de prioridad Alta están cerradas con su "Listo cuando".
- [ ] Cada indicador se calcula desde código guardado en Git, no a mano.
- [ ] Los controles de calidad pasan con el seed y con los datos de prueba.
- [ ] El mock y el backend Java devuelven los campos que usan los indicadores.
- [ ] `openspec validate feat-datos --strict` pasa.

## Glosario rápido (para todo el equipo)
- **KPI / indicador:** número que dice si algo va bien. Ejemplo: % de OTs con expediente completo.
- **Línea base:** el valor actual de un indicador, antes de fijarle una meta.
- **Expediente de la OT:** toda la información de una OT en un solo lugar: quién, dónde, qué, cuándo, evidencia y estado.
- **Arreglo a la primera visita (FTFR):** % de OTs resueltas sin volver ni rehacer el trabajo.
- **Seed:** datos de demo que se cargan al iniciar el sistema (`contract/seed.json`).
- **Mock:** versión simulada del backend que usa el seed mientras el backend Java no está listo.
- **Brecha:** algo que el brief pide y el contrato todavía no tiene.
- **Supuesto de diseño:** algo que el brief da por hecho y que el equipo decide asumir, proponer o dejar fuera, porque no hay una empresa real para comprobarlo.
- **Process mining:** técnica que reconstruye el recorrido real de un proceso a partir de su historial de eventos.
- **Usuario de solo lectura:** cuenta de base de datos que puede consultar, pero no modificar nada.

## Notas / bloqueos
- El reto define los roles Full Stack, Mobile Developer y Product Engineer. Este change formaliza el trabajo de datos para que tenga alcance y revisión como el resto.
- 2026-12-21: DATOS-01 a DATOS-03 tienen borrador. Se consolidaron cuatro análisis hechos con IA y se revisaron contra el repo (commit `82253e6`, ADR-0006); el registro está en `docs/datos/consolidacion-fuentes.md`. Pendiente: revisión del equipo y respuestas a las preguntas abiertas de `openspec/changes/feat-datos/design.md`.
- 2026-12-21: el analista propone tres decisiones para aprobar con el TL: cambios B-01 a B-04 en esta entrega, foto obligatoria cuando el tipo la requiere (B-08) y estado del equipo declarado por el técnico. Ver `openspec/changes/feat-datos/design.md`.
- 2026-12-21: se contrastó el alcance con una investigación del estado del arte (8 productos del mercado) y dos planificadoras. Resultado: B-06 pasa a esta entrega, B-11 es nueva y opcional, y hay dos ideas sin cambio de contrato (avance de la evidencia para el técnico y demo con visita fallida). Registro en `docs/datos/consolidacion-fuentes.md` §6.
- 2026-12-21: criterio de trabajo de datos: las decisiones vigentes se respetan, pero si el análisis muestra una opción mejor se propone con evidencia y, si conviene, se prototipa fuera del código compartido (`design.md`, decisión 9). Primera contrapropuesta: estado del expediente visible en las pantallas que ya existen (propuesta 7).
- 2026-12-21: prototipos fuera del código del equipo para defender las propuestas (decisión 9): datos de prueba (DATOS-08), tabla de hechos (DATOS-10), tablero de indicadores (DATOS-13), maqueta del expediente en pantallas (propuesta 7), memoria técnica del equipo (idea de GraphRAG, fuera del MVP) y escenario de visita fallida (DATOS-15). Índice en `docs/datos/README.md`.
- (Completar durante la tarea)
