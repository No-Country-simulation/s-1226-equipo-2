# Consolidación de fuentes para DATOS-01 a DATOS-03

- **Fecha:** 2026-12-21 · **Autor:** analista de datos
- **Insumos:** brief del reto (No Country); repo en el commit `82253e6` (incluye ADR-0006); cuatro análisis hechos con IA (IA 1 e IA 3 de planificación, IA 2 e IA 4 de investigación); notas propias del analista; verificación de normas hecha el 2026-12-21; investigación del estado del arte y dos planificadoras que la usaron (§6).
- **Para qué sirve:** dejar claro de dónde sale cada decisión de `matriz-trazabilidad.md` y `metricas.md`, y qué se dejó afuera y por qué.

> **En pocas palabras:** para definir el alcance se usaron cuatro análisis hechos con IA y una investigación de cómo resuelven este negocio 8 productos del mercado. Este documento registra qué se tomó, qué se descartó y por qué; qué cifras externas se verificaron (solo se usan las verificadas); y nuestra recomendación ante cada decisión del equipo que la investigación cuestiona (§6.3).

## 1. Qué cambió desde que se escribieron los análisis

Los cuatro análisis se hicieron sin ver el repo (IA 3 lo dice) o antes del acuerdo del 19-dic (ADR-0006). Desde entonces:

- El backend es **Java** y la demo usa el adaptador `mock` sobre `contract/seed.json`.
- `schema.sql` y `seed.sql` quedan solo como referencia: no hay Supabase en esta entrega.
- No hay offline real: la sincronización se simula en la UI.

Por eso, lo que dependía de Supabase (vistas SQL, roles de solo lectura, RLS) pasó a "fase con backend Java", y los indicadores se definen sobre campos del contrato (`openapi.yaml` 0.2.1).

## 2. Qué se adoptó

| Tema | De dónde viene | Dónde quedó |
|---|---|---|
| Supuestos ocultos del brief: jerarquía limpia, flujo lineal, conectividad, conformidad en el acto, recurrencias, origen de la OT, adopción | IA 1, IA 3 y notas del analista | Matriz §3 (S-01 a S-17) |
| Tres tipos de conocimiento: declarado, empírico y normativo | IA 3 | `design.md`, decisión 4 |
| Definiciones operacionales: universo, exclusiones, mediana y percentiles, línea base antes que metas | IA 3 | Métricas, reglas 3 a 7 |
| Hora del evento distinta de la hora de registro cuando hay offline | IA 3 y auditoría propia del 14-dic | Brecha B-07 |
| Expediente completo según el tipo de servicio | IA 1, IA 3 | K1, variantes estricta y MVP |
| Evaluación de la complejidad de los KPIs propuestos por el analista | IA 1, IA 3 | Métricas, "candidatos para después del MVP" |
| Problemas de la descentralización (captura en campo, consolidación, decisión) | IA 2, IA 4 | Supuestos S-12 y S-13; brechas B-04, B-05 y B-08 |
| Catálogos cortos para fallas (modo, causa, componente, acción) en lugar de texto libre | IA 2, IA 4 (con ISO 14224 como inspiración) | Brecha B-05, en versión mínima |
| IA, LangGraph y GraphRAG fuera del MVP: primero datos confiables | IA 1, IA 3 | `proposal.md`, "Out of Scope" |

## 3. Qué se descartó o adaptó, y por qué

| Propuesta | De dónde | Decisión | Motivo |
|---|---|---|---|
| Rediseñar los estados de la OT ("Programada", "En atención", "Pendiente de cierre") | IA 3 | Descartada | Los estados son una decisión cerrada (`Decisiones-MVP.md` §3.1) y el contrato ya separa la OT de la ejecución (`numero_ejecucion`). IA 3 no vio el repo. |
| Diccionario de datos con nombres en inglés (`work_order_id`, `asset_id`) | IA 3 | Adaptada | El contrato usa español y `snake_case`; la matriz usa los nombres reales. |
| Nuevas tareas DATOS-04, 05 y 06 con otra numeración | IA 3 | Adaptada | Chocaba con el backlog. Se mapearon: diccionario de datos → DATOS-02 y DATOS-07; dataset de prueba → DATOS-08; expediente → DATOS-09. |
| Fase de investigación (INV-01 a INV-05) con entrevistas y auditoría de planillas reales | IA 3 | Adaptada | Es una simulación: no hay empresa ni registros reales. Los supuestos se tratan como supuestos de diseño, y si No Country ofrece un mentor, se le hacen las preguntas de la §5. |
| GPS, QR, hash con firma PDF/A certificada, integración con ERP, matriz RACI con "Data Steward" | IA 4 | Fuera del MVP | `Decisiones-MVP.md` §4 acepta una firma "operativa, no certificada" y §5 deja fuera la auditoría avanzada; el MVP no tiene ERP. El contrato ya acepta un `sha256` al subir evidencia, para evitar duplicados. |
| "Riesgos antes de cerrar un contrato de datos" con proveedores | IA 2 | Reinterpretada | En este proyecto "contrato" es `contract/openapi.yaml`, no un contrato comercial. Lo útil (validar en origen, catálogos, auditoría) quedó en B-04, B-05 y B-08. |
| Ciclo de vida de 7 etapas atribuido a ISO 55013 | IA 4 | No usada | No aparece en el resumen ni en el índice público de la norma. |
| "No reemplazar las planillas" entendido como mantenerlas | IA 1, IA 3 y notas del analista | Corregida | El brief dice que el objetivo "no es simplemente reemplazar" las planillas: va más allá (una fuente única de información). Ver S-17. |
| Significado de "planilla" | IA 1, IA 3 | Precisada | En Perú "planilla" suele ser la nómina; en el español rioplatense de No Country es una hoja de cálculo o un formulario de registro. En el brief significa lo segundo. |

## 4. Verificación de afirmaciones externas

**Regla:** ninguna cifra se usa en la demo ni en un documento sin abrir y citar la fuente original. El 2026-12-21 se les pidió a IA 2 e IA 4 el sustento de cada cifra (fuente, enlace, página, cita textual, contexto y tipo de fuente), con permiso explícito para responder "no verificable". Después se revisaron por cuenta propia las fuentes clave.

### 4.1 Normas y benchmarks

| Afirmación | Citada por | Estado |
|---|---|---|
| ISO 55013:2024 da orientación para gestionar datos que sostienen los objetivos de gestión de activos, para organizaciones de cualquier tipo o tamaño | IA 3, IA 4 | ✅ Verificada: [iso.org/standard/82455](https://www.iso.org/standard/82455.html) |
| ISO 14224 define una taxonomía de 9 niveles y su alcance es petróleo, petroquímica y gas natural | IA 2, IA 4 | ✅ Verificada: [CPCON Group](https://cpcongroup.com/insights/article/iso-14224-equipment-taxonomy/) y muestra oficial de la norma citada por IA 4 |
| EN 13306:2017 es la edición vigente de la terminología de mantenimiento | IA 3, IA 4 | ✅ Verificada: [BSI](https://knowledge.bsigroup.com/products/maintenance-maintenance-terminology) |
| ISO 15489-1:2016 pide que los registros sean auténticos, fiables, íntegros y utilizables | IA 3, IA 4 | ✅ Verificada: [iso.org/standard/62542](https://www.iso.org/standard/62542.html) |
| Media del sector de arreglo a la primera visita: 77 % (Aquant, benchmark 2026) | Investigación del 14-dic | ✅ Verificada |
| ISO 55000:2024 e ISO 8000-1:2022 | IA 3 | ⚠️ Citadas, no revisadas |

### 4.2 Cifras de la investigación de IA 2 e IA 4

| Afirmación | Fuente declarada | Estado | ¿Se puede usar? |
|---|---|---|---|
| Tiempo efectivo de trabajo ("wrench time") de 20,4 %, que subió a 49,5 % al reducir actividades sin valor | Rizlan et al. (2018), *International Journal of Engineering & Technology*, [doi:10.14419/ijet.v7i4.23255](https://doi.org/10.14419/ijet.v7i4.23255) | ✅ El artículo existe y su resumen confirma las cifras | Sí, con contexto: **un solo caso** de mantenimiento en una planta industrial de Indonesia, no servicio técnico en campo |
| "Wrench time" promedio de 28 % (20–35 % según la cuadrilla) en una planta química | Rahman (2024), *Strategies for Improving Maintenance Efficiency and Reliability Through Wrench Time Optimization* (Acadlore) | ⚠️ El artículo existe; la cifra no se revisó | Solo con contexto (planta química) |
| El 98,1 % de los trabajadores operativos usa WhatsApp | IA 4: Syahputra et al., ResearchGate | ❌ La búsqueda por el título exacto solo devuelve estudios indonesios sobre organismos públicos, estudiantes y organizaciones sociales, ninguno con esa cifra ni sobre técnicos. Además, la "cita textual" que dio IA 4 está en español, algo improbable en un artículo escrito en otro idioma | **No** |
| Errores de transcripción: hasta 15 % (máquina a papel), 5–10 % (papel a oficina), 1–8 % por traspaso; 12–18 % de preventivos omitidos | OxMaint (blog de un proveedor de software de flotas) | ⚠️ El proveedor lo dice; no cita investigación propia | No en la demo |
| El 88 % de las hojas de cálculo tiene al menos un error | OxMaint, que lo toma de estudios de auditoría de hojas de cálculo | ⚠️ De segunda mano; no es de mantenimiento | No en la demo |
| Corregir un dato al final cuesta 10–100 veces más | OxMaint | ⚠️ Regla general de calidad ("1-10-100"), no una medición | Solo como regla general, sin cifra |
| Las empresas del cuartil superior gastan 20–30 % menos en mantenimiento | Cryotos (proveedor) citando a McKinsey sin enlace al original | ⚠️ De segunda mano | No, hasta encontrar el original de McKinsey |
| Los técnicos dedican 30–40 % del turno a tareas administrativas | Cryotos (proveedor) | ⚠️ Sin investigación propia citada | No |
| 30 % menos paradas y reparaciones 25 % más rápidas al usar el producto | Cryotos, sobre sus propios clientes | ❌ Afirmación de marketing | No |
| Las paradas no planificadas cuestan 50 000 millones de dólares al año | IA 2: *Plant Engineering* vía Cryotos · IA 4: Deloitte vía NRX | ❌ Cada IA le atribuye un origen distinto | No |
| El 70 % de las implementaciones de CMMS fracasa | Factory AI (proveedor), que habla de "estadísticas de la industria" sin fuente | ❌ Sin fuente primaria | No |
| Procesos desconectados como principal obstáculo (60 %) | Aberdeen (2005), copia en Scribd | ⚠️ La fuente dice **58 %**, no 60 %, y tiene 20 años | Solo con la cifra correcta y el año |
| Aumento del "wrench time" del 18 % con programación optimizada | Aberdeen (2005), copia en Scribd | ⚠️ Antiguo y de segunda mano | No en la demo |
| Atrasos de facturación de 30, 60 y más de 90 días | Level CFO | — Son tramos de antigüedad de cuentas, no una estadística | No aplica |
| Más de 6 500 técnicos usan la plataforma Wello | Wello (proveedor) | — Cifra de usuarios del producto; no sustenta nada sobre FieldFlow | No aplica |
| Casos en petróleo y gas (34 % → 51 %), salud (+28–35 %), estudio PLS-SEM (28,36 %), minería en Zambia (80 %), logística (70,19 %) | IA 2 | ❌ La propia IA 2 los marcó como no verificables | No |
| Mejora de 15–30 % del "wrench time" con FieldFlow; metas como FTFR ≥ 85 % o cumplimiento preventivo ≥ 95 % | IA 2, IA 4 | ❌ Eran proyecciones y metas propuestas por la IA, no hallazgos | No (contradice la regla de no inventar metas) |

### 4.3 Conclusiones

- **IA 2 fue más confiable:** marcó por su cuenta siete afirmaciones como no verificables. **IA 4 no marcó ninguna**, pero sostuvo la cifra de WhatsApp con una cita que no parece real y redondeó un 58 % a 60 %.
- **La mayoría de las cifras de impacto vienen de blogs de proveedores de software**, que tienen interés en que el problema parezca grande. Sirven como intuición, no como evidencia.
- **Para la demo se usan solo:** las normas verificadas (4.1), el benchmark de Aquant y, si hace falta un ejemplo de tiempo efectivo de trabajo, el estudio de Rizlan et al. aclarando que es un caso único. El argumento principal de la demo son **los datos de FieldFlow**, no estadísticas externas.

## 5. Decisiones propuestas y preguntas para el equipo

Propuestas del analista (2026-12-21), pendientes de aprobación del TL:
1. Cambios al contrato B-01 a B-04 en esta entrega.
2. Foto obligatoria cuando el tipo de servicio la requiere (B-08): el expediente completo usa la variante estricta.
3. El técnico declara el estado del equipo al completar el trabajo; el admin puede corregirlo (B-02).
4. Trabajos sin equipo (S-01): la documentación de IBM Maximo, Dynamics 365 Field Service, Siemens Asset Essentials e Infor EAM muestra que las OTs pueden asociarse a un equipo o a una ubicación o sede. Para el MVP se propone mantener el equipo obligatorio y crear en cada sede un equipo "Instalaciones generales". Las planificadoras del estado del arte prefieren el equipo opcional desde ya (ver §6.5).
5. Origen de la OT y OT de seguimiento (B-06) en esta entrega (ver §6.4).
6. Opcional, si sobra tiempo: tipo de foto antes o después (B-11).
7. Contrapropuesta: mostrar el estado del expediente de cada OT en las pantallas que ya existen, sin agregar un tablero (ver §6.3).

Preguntas abiertas (no las responde la investigación, son decisiones del equipo):
1. ¿El backend Java tendrá una base de datos consultable para análisis?
2. ¿Quién presenta la sección de datos en la demo? (Propuesta: el analista.)
3. ¿El guion de demo incluye una visita fallida, con reprogramación y segunda ejecución? (Propuesta de la planificadora A; ver §6.4.)

## 6. Investigación del estado del arte (2026-12-21)

**Insumos:** un reporte de investigación (cómo opera el negocio en 10 temas y cómo lo resuelven 8 productos, con 64 referencias) y dos planificadoras que lo convirtieron en cambios para FieldFlow: la **planificadora A** (la que el analista llamó «ia 1» en esta ronda) y la **planificadora B** («ia 2»). No son las IA 1 a IA 4 de las secciones anteriores.

### 6.1 Verificación por muestreo

| Afirmación del reporte | Cómo se comprobó | Resultado | ¿Se puede usar? |
|---|---|---|---|
| Salesforce vincula una OT con su OT de origen | Referencia oficial del objeto `WorkOrder` (developer.salesforce.com) | ✅ Tiene `ParentWorkOrderId` (editable) y `RootWorkOrderId` (solo lectura: la OT de nivel superior de la jerarquía) | Sí: respalda B-06 |
| Reseña de Capterra sobre una implementación de Salesforce Field Service que se alargó | capterra.ca | ✅ Existe: al cliente le prometieron 3 meses y llevaba más de 18 sin poder crear ni despachar una OT | Sí, como caso puntual (es una reseña, no una estadística) |
| Reseña de G2: los técnicos cargan los datos horas después, en su casa | Búsqueda en G2 | ⚠️ No se encontró como reseña. La idea aparece en el blog de Salesforce (muchos formularios se llenan al volver al vehículo o a la oficina). Las reseñas de G2 sí mencionan configuración compleja, flujos de varios pasos que frenan las tareas rápidas y lentitud de la app con poca señal | La idea sí, con la fuente correcta; la cita no |
| Las OTs pueden ir sobre una ubicación o sede | Documentación de Maximo, Dynamics 365, Siemens e Infor (revisada en §5) | ✅ | Sí |
| Afirmaciones marcadas [INFERENCIA] sobre pymes de Latinoamérica | No traen fuente | ⚠️ Son deducciones del investigador | Solo como hipótesis de diseño |

**Conclusión:** el reporte es confiable para describir cómo funcionan los productos, porque se apoya sobre todo en su documentación oficial. Hay que corregir la atribución de la cita de G2 y tratar las inferencias como hipótesis.

### 6.2 Lo que las planificadoras pidieron y ya existe

Ninguna tenía el contrato a la vista, y varios de sus "imprescindibles" ya están en `openapi.yaml` 0.2.1:

| Pedido | Dónde está hoy |
|---|---|
| Historial de cambios con actor y fecha | `OTDetalle.historial` (`actor`, `motivo`, `ocurrido_en`), solo se agregan registros. Guardar el valor anterior y el nuevo de cada campo es auditoría avanzada, fuera del MVP (`Decisiones-MVP.md` §5) |
| Horas reales de inicio y fin del trabajo | `Ejecucion.iniciada_en` y `cerrada_en` |
| Técnico líder y colaboradores | `Asignacion.es_dueno` |
| Nombre y cargo de quien recibe | `Conformidad.firmante_nombre` y `firmante_cargo` |
| Motivo cuando no hay firma | `resultado = sin_firma` con `comentario`; el evento `cierre_sin_firma` exige motivo |
| Hora de captura de la foto | `Evidencia.capturada_en` |
| Firma digitalizada, no certificada | `Conformidad.firma_url` |
| Mediciones con unidad | `Medicion` (`nombre`, `valor`, `unidad`). `valor` es texto: lo revisan los controles de DATOS-07 |
| Plantillas de checklist por tipo de servicio | `checklist_plantillas` del seed |
| Bloquear el cierre si falta evidencia | Checklist al 100 % y al menos una nota; la foto es B-08 |
| Visita fallida | `reprogramar` con motivo conserva la evidencia y abre una nueva ejecución (regla 7); el motivo como catálogo es B-04 |
| Estado y técnico de cada ejecución | Se derivan del historial (eventos y actor de `iniciar_trabajo`) junto con B-03 |
| Historial del equipo | `GET /equipos/{equipo_id}/historial` (RF-08) |
| Estado del equipo después de la intervención | Ya propuesto: B-02 |
| Choques de agenda | Solapamiento validado (`409 agenda_conflicto`, D11) |

**En números:** de los 9 cambios que la planificadora A puso en P0, 3 ya existen (estado por ejecución, eventos de cambio y reprogramación, motivo sin firma), 3 ya los habíamos propuesto (B-02, B-04 y B-08), 1 es nuevo (origen y OT de seguimiento), 1 es la discusión de S-01 y 1 choca con ADR-0006 (offline real).

### 6.3 Decisiones vigentes que se cuestionan: nuestra recomendación

Son acuerdos del equipo, no reglas fijas. Varios se tomaron pensando en un solo desarrollador durante 4 semanas y con backend Supabase (`Decisiones-MVP.md`, 12-dic, §4), una premisa que ya cambió. Para cada uno damos nuestra recomendación; donde proponemos cambiar, va como propuesta al TL en `design.md`.

| Idea | De quién | Decisión vigente | Nuestra recomendación | Por qué |
|---|---|---|---|---|
| Sincronización offline real como prioridad máxima | A y B | ADR-0006: se simula en la UI | **Mantener** en esta entrega | Es la pieza más cara (cola local, sincronización y conflictos) y la construyen el frontend y el backend Java. Desde datos dejamos listos B-07 y los eventos de sincronización (DATOS-05) para cuando llegue |
| Crear cliente, sede o equipo desde el formulario de la OT | A | Catálogos por seed, sin CRUD | **Mantener** | Crear catálogos al vuelo es la vía típica de duplicados (el mismo equipo con dos nombres), y eso rompe el historial del equipo. Si se reabre, que sea con reglas contra duplicados |
| Enlace para que el responsable apruebe después | B | El MVP cubre el caso con `sin_firma` y `cierre_sin_firma` | **Mantener y medir** | K8 muestra cuántas OTs cierran sin firma; si son muchas, ese es el dato para justificarlo después del MVP |
| Vista de agenda | A | Agenda editable: "Won't" | **Revisar:** agenda de solo lectura | El dolor D3 (planificación) está cubierto a medias. Una vista de solo lectura usa datos que ya existen (`asignaciones` con su ventana) y no agrega edición. Lo decide el Product Engineer |
| Indicadores fuera del MVP | Analista | `Decisiones-MVP.md` §5: dashboards y KPIs fuera | **Revisar** (propuesta 7 de `design.md`) | El criterio de éxito del reto es el expediente completo. Mostrar su estado en pantallas que ya existen no agrega un tablero y apoya el paso 10 del guion de demo. El resto de los indicadores lo presenta el analista fuera de la app |
| Reescribir el criterio de éxito del reto | A | Es del reto, no del equipo | **Mantener** | Se resuelve con la lectura práctica de K1: completo, pendiente o no aplica |
| Nombres de campo en inglés | B | Contrato en español y `snake_case` | **Mantener** | Coherencia con el resto del contrato |

### 6.4 Lo nuevo que sí se propone

- **B-06 pasa a esta entrega:** `origen` (con el valor nuevo `seguimiento`) y `ot_origen_id`. Es el patrón del mercado para la visita que no se pudo terminar y permite que K4 cuente las vueltas por vínculo y no por fechas. Separa la OT de seguimiento (cuenta como vuelta) de la OT por hallazgo (otro problema encontrado en la visita; no cuenta).
- **B-11, nueva y opcional:** tipo de foto (`antes`, `despues`, `otro`). Encaja con las 2 fotos del paso 6 del guion de demo.
- **B-10** sigue después del MVP, como candidata si sobra tiempo.
- **Ideas sin cambio de contrato:**
  - **Avance de la evidencia para el técnico** (A): es la regla de K1 aplicada a los elementos 7 a 11 mientras la OT está en curso. En el seed, la OT-2026-0002 va 2 de 5 (le faltan conformidad, firma y fotos). Forma parte de la propuesta 7 de `design.md`; el script ya lo calcula.
  - **Demo con visita fallida** (A): primera ejecución bloqueada, reprogramación con motivo, segunda ejecución y cierre. Muestra B-03, B-04, K4 y K7 con datos propios. Queda como pregunta abierta.
  - **Elegir qué hacer cuando la visita falla** (B): reprogramar, o cerrar con diagnóstico y crear una OT hija. La primera opción ya existe; la segunda depende de B-06.
  - **Captura rápida tipo mensajería** (B): idea de experiencia para el móvil; no cambia los datos.

### 6.5 Sobre S-01 (equipo opcional)

Las dos planificadoras recomiendan hacer `equipo_id` opcional desde ya, con la sede obligatoria. El analista mantiene la propuesta del equipo "Instalaciones generales" para el MVP: ningún paso del guion de demo (`FieldFlow-MVP.md` §8) usa una OT sin equipo, y un equipo opcional obliga a cambiar la lista, el detalle y el historial del equipo. Los indicadores y el script ya funcionan con las dos opciones. Decide el TL.

### 6.6 Valoración de las planificadoras

- **A:** la más completa y cercana al negocio; aporta el escenario de demo y el indicador de avance. Infla la prioridad: 9 cambios en P0.
- **B:** más breve; aporta la aprobación diferida y la decisión guiada ante una visita fallida. Usa nombres en inglés y propone piezas que exigen backend nuevo.
