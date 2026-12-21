# Datos de FieldFlow: empieza aquí

> Trabaja en `feat-datos` (contexto `mvp-v1`). Alcance y decisiones: `openspec/changes/feat-datos/`. Backlog: `tasks/TASK-feat-datos.md`.

## En una frase

El trabajo de datos se asegura de que **cada OT guarde toda su información** (el criterio de éxito del reto) y de que el equipo **pueda medirlo** con indicadores calculados sobre el contrato, sin inventar cifras.

## El panorama en un diagrama

```mermaid
flowchart TB
    subgraph pide["1 · Qué pide el cliente"]
        direction LR
        brief["Brief del reto<br/>8 preguntas y 7 dolores"] --> matriz["Matriz de trazabilidad<br/>¿qué dato responde cada pregunta?"] --> brechas["Brechas B-01 a B-11<br/>campos que faltan"]
    end
    subgraph construye["2 · Qué construye el equipo"]
        direction LR
        contrato["contract/openapi.yaml<br/>el contrato"] --> app["App: admin y técnico<br/>(mock hoy, Java después)"] --> datos["Datos de las OTs"]
    end
    subgraph mide["3 · Cómo se mide y se decide"]
        direction LR
        prueba["Datos de prueba sintéticos"] --> indicadores["Indicadores K1 a K8<br/>metricas.md"] --> decisiones["Decisiones del TL<br/>y demo"]
    end
    pide -- "lo que falta se propone al contrato" --> construye
    construye -- "los datos alimentan los indicadores" --> mide
```

Así se lee: el brief dice qué necesita saber el cliente; la matriz busca en el contrato el dato que lo responde; lo que falta se propone como campo nuevo; con los datos de la app se calculan los indicadores, y los indicadores ayudan a decidir y a mostrar el resultado en la demo.

> Los diagramas de estos documentos están escritos en Mermaid: GitHub los dibuja solos. En VS Code hace falta una extensión de vista previa de Mermaid. Para exportarlos como imagen, sirve el comando del equipo en `scripts/pdf/README.md` (sección Diagramas).

## Qué leer según tu rol

| Rol | Empieza por | Para qué | Qué te toca |
|---|---|---|---|
| **Frontend** (Next.js) | `modelo-de-datos.md` §1, §3, §4 y §6; `metricas.md`, K1 | Entender las entidades, las rutas y qué mostrar en cada pantalla | Mostrar fechas en hora local, manejar el `409` y, si se aprueba la propuesta 7, el estado del expediente |
| **Backend** (Java) | `modelo-de-datos.md` §1, §2, §5 y §6; `matriz-trazabilidad.md` §4 | Saber qué validar y qué campos se proponen | Respetar el contrato y, si se aprueban, exponer B-01 a B-04, B-06 y la regla B-08 |
| **IA** | `modelo-de-datos.md` §1.4 y §6; `memoria-tecnica/README.md` | Saber qué datos hay, su calidad y qué falta para usarlos | Nada en el MVP; el prototipo de memoria técnica muestra el camino y por qué importa B-05 |
| **Product Engineer** | `matriz-trazabilidad.md` §1 a §3; `metricas.md` (resumen) | Revisar que la matriz refleje bien el brief | Revisión de DATOS-02 y decidir la agenda de solo lectura |
| **TL** | `openspec/changes/feat-datos/design.md` (propuestas y preguntas) | Ver qué se propone y por qué | Aprobar o descartar 7 propuestas y responder 3 preguntas |

## Lo que hay que decidir

| # | Propuesta | Afecta a | Evidencia |
|---|---|---|---|
| 1 | Campos B-01 a B-04 en esta entrega | Contrato, mock, backend | `matriz-trazabilidad.md` §4 |
| 2 | Foto obligatoria cuando el tipo la requiere (B-08) | Regla 4, ejecución | `metricas.md`, K1 |
| 3 | El técnico declara el estado del equipo (B-02) | Ejecución, detalle | Pregunta 8 del brief |
| 4 | Trabajos sin equipo: equipo "Instalaciones generales" | `seed.json` | `consolidacion-fuentes.md` §6.5 |
| 5 | Origen de la OT y OT de seguimiento (B-06) | Alta de OT | `metricas.md`, validación de K4 |
| 6 | Foto de antes y después (B-11), opcional | Evidencia | — |
| 7 | Estado del expediente en las pantallas que ya existen | Detalle admin, ejecución | Maqueta y tablero |

Preguntas abiertas: ¿el backend Java tendrá una base de datos para análisis?, ¿quién presenta la sección de datos en la demo?, ¿el guion incluye una visita fallida?

## Los archivos (33)

| Grupo | Archivos | Para qué |
|---|---|---|
| **Para leer** (10) | Este `README.md`, `modelo-de-datos.md`, `matriz-trazabilidad.md`, `metricas.md`, `consolidacion-fuentes.md`, `demo-visita-fallida.md`, `memoria-tecnica/README.md` y 3 fichas de ejemplo | La documentación. DATOS-02 es la matriz y DATOS-03 las métricas; la consolidación explica de dónde salió cada decisión |
| **Alcance OpenSpec** (4) | `openspec/changes/feat-datos/`: `proposal.md`, `design.md`, `tasks.md`, `specs/datos/spec.md` | DATOS-01: el alcance del trabajo de datos; pasa `openspec validate feat-datos --strict` |
| **Backlog** (2) | `tasks/TASK-feat-datos.md` (DATOS-01 a 15) y una línea en `tasks/README.md` | Tareas para el tablero del proyecto |
| **Scripts** (7) | `scripts/*.py` | Calculan, controlan y generan; ver la tabla de abajo |
| **Datos** (10) | 5 en `datos-prueba/` y 5 en `tablero/` (la página y sus 4 archivos) | Datos sintéticos, escenario de demo y archivos del tablero |

Fuera del repo hay dos prototipos del analista: el **tablero de indicadores** y la **maqueta del expediente en pantallas**. Para verlos, pedir el enlace.

## Los scripts

Python 3.9 o superior, sin dependencias. Se corren desde la raíz del repo y dan el mismo resultado cada vez. En Windows, usa `python` (o `py`) en lugar de `python3`; los scripts escriben en UTF-8 y con saltos de línea `\n`, así que el resultado es idéntico en cualquier sistema.

| Script | Qué hace | Tarea |
|---|---|---|
| `kpis_seed.py` | Calcula K1 a K8 sobre cualquier archivo con la forma de `contract/seed.json` | DATOS-03 |
| `controles_integridad.py` | Revisa que los datos cuenten una historia posible según el contrato; sale con código 1 si hay problemas | DATOS-07 |
| `generar_datos_prueba.py` | Genera 140 OTs sintéticas en dos versiones: contrato actual y con los campos propuestos | DATOS-08 |
| `hechos_ot.py` | Una fila por OT con sus fechas, tiempos e indicadores | DATOS-10 |
| `tablero_datos.py` | Archivos del tablero de indicadores, con su código adentro | DATOS-13 |
| `memoria_tecnica.py` | Grafo del conocimiento técnico y ficha de un equipo | Fuera del MVP |
| `escenario_visita_fallida.py` | Escenario de demo OT-2026-0010 | DATOS-15 |

```bash
python3 docs/datos/scripts/kpis_seed.py                    # indicadores del seed de la demo
python3 docs/datos/scripts/controles_integridad.py         # controles del seed de la demo
python3 docs/datos/scripts/generar_datos_prueba.py         # regenera los datos de prueba
python3 docs/datos/scripts/kpis_seed.py docs/datos/datos-prueba/seed-sintetico.json
```

## Glosario

- **OT (orden de trabajo):** un servicio a realizar, con cliente, sede, equipo, tipo, prioridad y ventana horaria.
- **Ejecución (visita):** cada vez que el técnico trabaja en la OT. Una OT reprogramada a mitad del trabajo tiene varias.
- **Asignación:** qué técnico atiende la OT y en qué ventana. Hay un solo técnico dueño.
- **Expediente:** los 11 elementos que debe tener una OT cerrada (cliente, ubicación, equipo, trabajo, técnico, cierre, checklist, notas, conformidad, firma y fotos).
- **Conformidad:** lo que dice el cliente al terminar: conforme, conforme con observaciones, no conforme o sin firma.
- **Contrato:** `contract/openapi.yaml`, la descripción exacta de los datos y las rutas que usan el frontend y el backend.
- **Seed:** `contract/seed.json`, los datos de la demo. **Mock:** la versión de la API que usa el frontend mientras no esté el backend Java.
- **Brecha (B-xx):** algo que el brief pide y el contrato no tiene.
- **Indicador o KPI (K1 a K8):** una cifra que responde una pregunta de gestión, por ejemplo "¿qué parte de las OTs se arregló a la primera?".
- **Línea base:** el valor de un indicador hoy, antes de fijar una meta.
- **Datos sintéticos:** datos inventados por un programa, con forma realista, para probar. No describen una operación real.
- **Tabla de hechos:** una tabla con una fila por OT y sus fechas y tiempos, base de los indicadores.
- **GraphRAG:** una técnica de IA que guarda el conocimiento en un grafo y lo consulta para responder preguntas. El prototipo de memoria técnica hace solo la parte de consulta.
