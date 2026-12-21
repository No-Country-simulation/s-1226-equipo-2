# Memoria técnica del equipo (prototipo, fuera del MVP)

> Ejercicio del analista de datos, hecho fuera del código del equipo (`openspec/changes/feat-datos/design.md`, decisión 9). Usa los datos de prueba **sintéticos** de DATOS-08. No es parte del MVP: la IA quedó fuera del alcance (`proposal.md`).

## Qué problema ataca

El dolor D6 del brief: el historial del equipo es difícil de consultar (fallas, reparaciones, componentes, último mantenimiento). El MVP ya tiene `GET /equipos/{equipo_id}/historial`, pero devuelve una lista de OTs; para saber **qué le pasa** a un equipo hay que leerlas todas. La idea original del analista era un GraphRAG: un grafo del conocimiento técnico que un modelo de lenguaje consulta para responder preguntas. La planificadora A del estado del arte propuso lo mismo como diferenciador ("memoria técnica contextual del equipo").

## Qué hace este prototipo

1. **Arma un grafo** con lo que FieldFlow ya registra y con lo que se extrae del texto libre:

```mermaid
graph LR
  Cliente((Cliente)) --- Sede((Sede))
  Sede --- Equipo((Equipo))
  OT((OT)) -- sobre --> Equipo
  OT -- reporta --> Sintoma((Síntoma))
  OT -- seguimiento_de / hallazgo_de --> OT2((OT original))
  OT -- reprogramada_por --> Motivo((Motivo))
  Visita((Visita)) -- de --> OT
  Visita -- hecha_por --> Tecnico((Técnico))
  Visita -- interviene --> Componente((Componente))
  Visita -- mide --> Medicion((Medición))
```

2. **Recupera la memoria de un equipo** (`ficha()`): síntomas que se repiten, componentes intervenidos, técnicos que lo conocen, motivos de reprogramación, OTs vinculadas, tendencia de las mediciones, línea de tiempo y sugerencias para la próxima visita. Ese es el contexto que un modelo de lenguaje recibiría para redactar la respuesta. **La generación con un modelo no está hecha**: solo la recuperación.

3. **Responde una pregunta en lenguaje natural** buscando el equipo por sus palabras (nombre, marca, sede, cliente). Si varios coinciden, pide elegir por número de serie.

```mermaid
sequenceDiagram
    actor P as Persona
    participant B as buscar_equipo()
    participant G as Grafo
    participant F as ficha()
    participant M as LLM (futuro)
    P->>B: ¿Qué le pasó al chiller de la Torre B?
    B->>G: busca "chiller" y "torre b"
    G-->>B: SY-CHI-1014
    B->>F: arma la memoria del equipo
    F->>G: lee OTs, visitas, fallas y mediciones
    F-->>P: ficha en Markdown (hoy)
    F--)M: ficha como contexto (futuro)
    M--)P: respuesta redactada (futuro)
```

Las flechas punteadas son lo que faltaría: pasarle la ficha a un modelo de lenguaje (LLM, como los que responden en un chat) para que redacte la respuesta citando las OTs. Hoy la ficha se lee tal cual.

## Cómo correrlo

```bash
python3 docs/datos/scripts/memoria_tecnica.py                         # resumen del grafo y cobertura
python3 docs/datos/scripts/memoria_tecnica.py --fichas 3               # escribe las fichas de los 3 equipos con más visitas
python3 docs/datos/scripts/memoria_tecnica.py --equipo SY-CHI-1014     # ficha de un equipo
python3 docs/datos/scripts/memoria_tecnica.py --pregunta "¿qué le pasó al chiller de la Torre B del Edificio Mirador?"
python3 docs/datos/scripts/memoria_tecnica.py --exportar-grafo /tmp/grafo.json   # nodos y aristas en JSON
```

Python 3.9 o superior, sin dependencias. Por defecto lee `docs/datos/datos-prueba/seed-sintetico-propuestas.json`.

## Ejemplo

`ficha-SY-CHI-1014.md`: un chiller con «ruido en el compresor» 4 veces, el compresor intervenido 6 veces, una visita fallida por falta de repuesto y un cliente que dice que la falla sigue. La ficha sugiere buscar la causa de fondo y llevar el repuesto. Hoy esa conclusión exige leer 8 OTs una por una.

## Lo que muestra para el equipo

- **La extracción desde texto libre es frágil.** Con los datos sintéticos la cobertura sale casi completa (100 % de síntomas, 98 % de componentes), porque el vocabulario coincide con el del generador; la visita sin componente es una de nota genérica ("ok"). Con texto real hay que medirla, y por eso **B-05** (falla, causa, componente y acción como catálogo) convierte esta memoria de una adivinanza en un dato.
- **B-06 agrega las aristas `seguimiento_de` y `hallazgo_de`**: sin ellas, la memoria no distingue una falla que vuelve de un problema nuevo.
- **B-02 aporta el estado actual del equipo** a la ficha; sin B-02 la ficha dice "sin dato".

## Qué faltaría para un GraphRAG completo (para quien trabaje en IA)

| Pieza | Hoy en el prototipo | Para hacerlo en serio |
|---|---|---|
| Extracción de entidades | Palabras clave de un vocabulario fijo | Catálogos de B-05 en la app y, para el texto que quede, un modelo que extraiga síntoma, causa, componente y acción, medido contra un conjunto revisado a mano |
| Grafo | Diccionarios en memoria, se arma en cada corrida | Una base de grafos o tablas de nodos y aristas, actualizada con cada transición |
| Búsqueda | Palabras y pares de palabras sobre nombre, marca, sede y cliente | Búsqueda semántica (embeddings) sobre equipos, fallas y notas, más filtros por cliente o sede |
| Respuesta | Ficha en Markdown con reglas simples | Un modelo de lenguaje que redacte la respuesta usando solo la ficha y que cite las OTs |
| Evaluación | Ninguna | Preguntas de prueba con su respuesta esperada y control de que no invente datos |

## Límites

- Datos sintéticos: las fichas no describen equipos reales.
- Sin modelo de lenguaje, sin claves de API y sin servicios externos.
- La ficha incluye nombres de técnicos (datos internos de la operación). Con datos reales, revisar en DATOS-14 quién puede verla.
