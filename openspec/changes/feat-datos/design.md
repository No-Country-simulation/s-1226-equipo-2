# Design: feat-datos

## Context
- Fuente de verdad: `contract/openapi.yaml` 0.2.1. Datos de la demo: `contract/seed.json`, leídos por el adaptador `mock`. `contract/schema.sql` y `contract/seed.sql` son referencia de reglas y no se ejecutan en esta entrega (ADR-0006).
- La demo no tiene offline real ni Supabase: la sincronización se simula en la UI.
- El reto es una simulación de No Country: no hay una empresa real que entrevistar ni registros históricos que auditar.
- Decisiones del equipo que este change respeta: estados canónicos y reglas de `Decisiones-MVP.md` §3; "dashboards/KPIs" está fuera del MVP (§5), por eso aquí se definen y se calculan los indicadores, pero no se construye un tablero dentro de la app (ver la contrapropuesta 7).

## Decisions
1. **Los indicadores se definen sobre campos del contrato, no sobre tablas.** Así funcionan igual con el mock y con el backend Java. Si el backend expone una base de datos, se traducen a SQL tomando `schema.sql` como referencia.
2. **Precedencia de fuentes:** `openapi.yaml` > `seed.json` > `schema.sql`. Un campo que solo existe en `schema.sql` (por ejemplo `ultimo_mantenimiento_at`) cuenta como brecha del contrato.
3. **Sin metas inventadas.** Cada indicador tiene línea base sobre los datos disponibles; la meta la fija el equipo después. Única excepción: el expediente completo de las OTs de la demo (meta 100 %), porque es el criterio de éxito.
4. **Tres tipos de conocimiento:** declarado (lo que dice el brief), normativo (estándares y literatura) y empírico (datos u observación real). En esta simulación no hay conocimiento empírico, así que los supuestos se etiquetan como "supuestos de diseño" con una decisión explícita.
5. **Cambios de datos solo por contrato.** Todo campo nuevo entra por PR a `openapi.yaml`, con su reflejo en `seed.json` y en el mock en el mismo PR. Nombres en español y `snake_case`, como el resto del contrato.
6. **Calidad en origen antes que limpieza posterior.** Se prefieren catálogos cortos y validaciones en el contrato antes que corregir texto libre después.
7. **Evidencia externa clasificada.** Una cifra de la investigación externa solo se usa en documentos o en la demo si su fuente está verificada (ver `docs/datos/consolidacion-fuentes.md`).
8. **Cálculo reproducible.** La línea base usa como fecha de referencia el último momento registrado en el seed, no la fecha del sistema.
9. **Contrapropuestas con evidencia.** Las decisiones vigentes del equipo se respetan, pero no son fijas. Cuando el análisis muestra una opción más efectiva o coherente, se registra como propuesta con su argumento y su costo para los demás, y el analista puede desarrollarla como prototipo fuera del código compartido (`docs/datos/`). Si se descarta, queda el registro y el análisis.

## Data flow (demo)
`contract/seed.json` → adaptador `mock` (estado en memoria) → `/api/v1` (`GET /ots`, `GET /ots/{ot_id}`, `GET /equipos/{equipo_id}/historial`) → cálculo de indicadores (script o función) → resultados para la demo.

Mientras el mock no esté listo, la línea base se calcula directo sobre `seed.json` con `docs/datos/scripts/kpis_seed.py`, que reproduce la forma del contrato (por ejemplo, convierte `fecha` + `hora_inicio`/`hora_fin` en `ventana_inicio`/`ventana_fin`).

## Risks
- **Paridad mock ↔ Java:** si el backend Java no expone los mismos campos, los indicadores dejan de calcularse igual. Mitigación: revisar los campos críticos al integrar `API_MODE=remote`.
- **Muestra pequeña:** con 3 OTs, los indicadores solo demuestran que son calculables, no rendimiento. Mitigación: datos de prueba (DATOS-08) etiquetados como sintéticos.
- **Ampliación de alcance:** la investigación externa sugiere GPS, QR, firma certificada, ERP e IA; la del estado del arte suma offline real, aprobación diferida por enlace y alta de catálogos desde la OT. Mitigación: quedan como post-MVP en la consolidación.
- **Cifras no verificadas:** riesgo de presentar estadísticas de proveedores como hechos. Mitigación: decisión 7.

## Proposals (pendientes de aprobación del TL)
Propuestas del analista del 2026-12-21, para llevar a la reunión como decisiones a aprobar:
1. **Cambios al contrato B-01 a B-04 en esta entrega:** fecha de creación de la OT, estado del equipo, lista de ejecuciones de la OT y motivo de reprogramación como catálogo. Se hacen ahora porque después cuestan más: el backend Java y las pantallas se construyen sobre el contrato.
2. **Foto obligatoria cuando `requiere_foto = true` (B-08):** el expediente completo usa la variante estricta. Cambia la regla 4 del README y de `Decisiones-MVP.md` §3, y obliga a agregar fotos a la OT-2026-0009 del seed (DATOS-06).
3. **El técnico declara el estado del equipo** al completar el trabajo (operativo, con observaciones o fuera de servicio); `finalizar` lo copia al equipo y el admin puede corregirlo. Afecta a `feat-ejecucion-conformidad`.
4. **Trabajos sin equipo (S-01):** los sistemas de mantenimiento del mercado permiten OTs sobre una ubicación o sede, no solo sobre un equipo. En el MVP se mantiene el equipo obligatorio y se crea en cada sede un equipo "Instalaciones generales" en `seed.json`; hacer `equipo_id` opcional queda para después del MVP. Las dos planificadoras del estado del arte prefieren el equipo opcional desde ya; el analista mantiene esta propuesta porque ningún paso del guion de demo (`FieldFlow-MVP.md` §8) usa una OT sin equipo, y los indicadores ya soportan las dos opciones. Decide el TL.
5. **Origen de la OT y OT de seguimiento (B-06) en esta entrega:** `origen` (`solicitud_cliente`, `preventivo`, `hallazgo_en_visita`, `seguimiento`, `interno`) y `ot_origen_id`, opcionales al crear la OT. Es el patrón del mercado para una visita que no se pudo terminar (por ejemplo, `ParentWorkOrderId` en Salesforce) y permite que K4 cuente las vueltas por vínculo y no por fechas. Afecta al formulario de creación (`feat-admin-ots`).
6. **Opcional, si sobra tiempo: tipo de foto (B-11):** `momento` (`antes`, `despues`, `otro`) en `Evidencia`. Encaja con las 2 fotos del paso 6 del guion de demo. Afecta a `feat-ejecucion-conformidad`.
7. **Contrapropuesta a "dashboards/KPIs fuera del MVP" (`Decisiones-MVP.md` §5): estado del expediente en pantallas que ya existen.** El detalle de OT del admin y la pantalla de ejecución del técnico muestran cada elemento del expediente como completo, pendiente o no aplica (regla de K1), y el técnico ve su avance (por ejemplo, 2 de 5). No agrega un tablero, apoya el paso 10 del guion de demo (el admin revisa la evidencia antes de finalizar) y muestra en vivo el criterio de éxito del reto. El cálculo ya existe (`elementos_expediente` en `docs/datos/scripts/kpis_seed.py`). Si se descarta, el analista presenta los indicadores fuera de la app (DATOS-15). Afecta a `feat-admin-ots` y `feat-ejecucion-conformidad`.

## Prototipos (evidencia para las propuestas)
Hechos con la decisión 9, fuera del código compartido (índice en `docs/datos/README.md`):
- **Datos de prueba sintéticos** (DATOS-08) en dos versiones con los mismos hechos, para medir qué cambia con B-01, B-02, B-04 y B-06.
- **Tabla de hechos de la OT** (DATOS-10), con las mismas reglas que `kpis_seed.py`.
- **Tablero de indicadores** fuera de la app, sobre los datos de prueba (evidencia de la propuesta 7).
- **Maqueta del expediente** en el detalle del admin y en la ejecución del técnico (propuesta 7).
- **Memoria técnica del equipo**: la parte de recuperación de un GraphRAG, sin modelo de lenguaje (argumento para B-05).
- **Escenario de visita fallida** para la demo (pregunta abierta 3).

## Open Questions (para el TL y el equipo)
- ¿El backend Java tendrá una base de datos consultable en modo lectura para análisis? (No bloquea la demo.)
- ¿Quién presenta la sección de datos en la demo? (Propuesta: el analista, 2 o 3 minutos.)
- ¿El guion de demo incluye una visita fallida: primera ejecución bloqueada, reprogramación con motivo y segunda ejecución? (Muestra B-03, B-04, K4 y K7 con datos propios.)
