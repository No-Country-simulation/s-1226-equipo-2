# FieldFlow — Documentación y contrato

Documentación de kickoff y artefactos de contrato para el MVP de FieldFlow
(gestión de operaciones técnicas en campo · simulación No Country).

**Estado (2026-12-19): alcance v2 cerrado + acuerdo de equipo actualizado.** El
backend lo implementa otro integrante en **Java**; el frente entrega una **PWA
Next.js** con pantallas alimentadas por un **adaptador mock** (`contract/seed.json`)
mientras el API real no está lista. `contract/openapi.yaml` es la fuente de verdad;
`schema.sql`/`seed.sql` quedan como referencia de reglas de negocio, no se ejecutan.
Se retira Flutter. El scaffold de `web/` ya existe; las pantallas se implementan
en los changes `feat-*`.

## Por dónde empezar

| Si quieres… | Lee |
|---|---|
| Entender el MVP en 10 minutos | `FieldFlow-MVP.md` (o el PDF) |
| Ver decisiones y alcance final | `Decisiones-MVP.md` |
| Implementar contra la API | `contract/openapi.yaml` |
| Montar Supabase (diferido, solo referencia) | `contract/README.md` + `contract/schema.sql` + `contract/seed.sql` |
| Entender el porqué de una decisión | `docs/adr/` (ADR-0006 = acuerdo actual) |
| Ver el análisis y los diagramas | `FieldFlow-Referencia.md` (o el PDF) |
| Saber qué faltaba para arrancar | `PENDIENTES-ALCANCE-V2.md` (histórico) |
| Construir la PWA | `web/README.md` + `openspec/changes/archive/2026-12-29-mvp-v1/` + `design/` |

## Estructura

```
.
├── FieldFlow-MVP.md          # Kickoff corto (alcance, estados, demo, DoD)
├── FieldFlow-Referencia.md   # Análisis completo, DER, flujos, arquitectura
├── Decisiones-MVP.md         # D1–D26 cerradas + alcance v2
├── PENDIENTES-ALCANCE-V2.md  # Qué falta para arrancar (specs, diseño, tareas)
├── AGENTS.md                 # Constitución del proyecto (pendiente 13-dic)
├── openspec/                 # SDD (ver sección “Trabajo en equipo con OpenSpec”)
├── design/                   # Wireframes y referencia de diseño
├── web/                      # PWA Next.js 16 + TypeScript + Tailwind (scaffold listo)
├── contract/
│   ├── openapi.yaml          # Contrato OpenAPI 3.1 (fuente de verdad)
│   ├── schema.sql            # DDL Supabase + RLS + RPC de transición
│   ├── seed.sql / seed.json  # Dataset de demo estable
│   └── README.md             # Orden de aplicación y reglas
├── docs/adr/                 # 0001 contrato · 0002 auth · 0003 offline · 0004 storage · 0005 PWA
├── diagramas/                # Diagramas (Mermaid + PNG)
├── scripts/                  # Pipeline de PDF (pandoc + Mermaid + Chrome)
└── *.pdf                     # Versiones imprimibles
```

## Trabajo en equipo con OpenSpec

- **`openspec/changes/archive/2026-12-29-mvp-v1/` = referencia global (no asignar como tarea suelta).** Contiene la visión integral del MVP, diseño/decisiones de contexto y el conjunto de specs. Úsalo para entender el todo y para coherencia; no es donde cada persona “toma una feature” para implementar de forma aislada.
- **`openspec/changes/feat-*` = unidades de trabajo asignables.** Cada integrante toma **un solo** change asignado (o los indicados) y trabaja ahí:
  - `feat-auth` (auth/sesión/roles)
  - `feat-ots-tecnico` (técnico: Mis OTs, detalle, transiciones de campo)
  - `feat-ejecucion-conformidad` (ejecución + conformidad)
  - `feat-offline-sync` (PWA offline/outbox)
  - `feat-admin-ots` (admin mínimo)
- **Orden sugerido:** primero `feat-auth`; luego en paralelo `feat-admin-ots` y `feat-ots-tecnico`; después `feat-ejecucion-conformidad`; `feat-offline-sync` al final o integrado por etapas según el equipo.
- **Fuentes de verdad:** `contract/openapi.yaml`, `Decisiones-MVP.md`, `FieldFlow-MVP.md`, diseño en `design/`. Si hay duda, prevalecen estos sobre notas sueltas.
- **Convención en PRs/issues:** indicar “Trabaja en `feat-<nombre>` (contexto `mvp-v1`)”. Ajustes globales (contrato/decisiones/diseño) se discuten y se reflejan en `mvp-v1` y luego en los `feat-*` afectados.
- **Validación:** antes de cerrar un change, ejecutar `openspec validate <nombre-change> --strict` (ej. `openspec validate feat-auth --strict`).

## Estado de la entrega (demo con mocks)

- **Backend:** Java, desarrollado por otro integrante. Se conecta mediante
  `API_MODE=remote` + `API_BASE_URL`; el contrato es `contract/openapi.yaml`.
- **Frontend:** `web/` (Next.js 16). Las 9 pantallas Must se implementan en los
  changes `feat-*`; los datos salen de `contract/seed.json` en modo `mock`.
- **Diseño:** `design/fieldflow.pen` es la referencia visual; los textos de los
  mockups se sustituyen por los datos del seed (por ejemplo, Hotel Aurora en vez de
  Acme Corp).
- **Alcance de la demo:** sin Supabase, sin Service Worker ni IndexedDB reales.
  Los estados de sincronización y el panel T6 se muestran solo en la UI.
- **Pendiente de coordinar con backend:** `GET /ots` (listado admin, pantalla A2)
  no estaba en el contrato 0.2.0; se agregó en la versión actual del OpenAPI.

## PDFs

Los PDFs se generan con el estilo original del 9-dic-2026 (portada, índice en
Referencia, Liberation Sans / Noto Sans, A4 y pie `Página X de Y`). Para
regenerarlos:

```bash
./scripts/render-pdf.sh            # los dos documentos
./scripts/render-pdf.sh mvp        # solo el MVP
./scripts/render-pdf.sh referencia # solo la Referencia
```

Antes de reemplazar, la versión anterior queda en `.backups/pdf/`; el script
retiene solo los **2 backups más recientes** por documento. Detalle del estilo y
requisitos en `scripts/pdf/README.md`.

- `FieldFlow-MVP.pdf` — 8 págs. (el original tenía 5; creció por las secciones
  de decisiones y DoD).
- `FieldFlow-Referencia.pdf` — 30 págs. (el original tenía 29; creció con la
  arquitectura de la PWA).

**Solo estos dos PDFs se comparten con el equipo.** Las copias originales del
9-dic quedaron archivadas en `.backups/originales/` (fuera de git) como
referencia de estilo.

## Dataset de demo

- 3 usuarios: 1 admin, 2 técnicos (credenciales en `contract/README.md`).
- 2 clientes, 3 sedes, 4 equipos, 2 tipos de servicio con plantilla.
- 3 OTs: una asignada para hoy, una en ejecución y una finalizada con historial.
- OT hace referencia a una orden de trabajo 
- La OT `OT-<año>-0001` es la que recorre el guion de demo.

## Reglas que no se negocian

1. Estados solo cambian por comando con `estado_esperado`; si no coincide → `409`.
2. Retroceder exige `motivo`; el historial es append-only.
3. El técnico deja la OT en `pendiente_conformidad`; el admin la finaliza (`finalizar` o `cierre_sin_firma`).
4. Evidencia mínima con dos puertas: checklist + ≥1 nota para `pendiente_conformidad`; conformidad registrada para `finalizada`. Fotos recomendadas.
5. Fechas en UTC en backend; visualización local en la PWA.
6. Los efectos de asignar, reprogramar, ejecutar y cerrar ocurren dentro del RPC, no en endpoints separados.

## Verificación de la Etapa 0

- `contract/openapi.yaml`: validado con Redocly (sin errores).
- `contract/seed.json`: JSON válido.
- `contract/schema.sql` + `seed.sql`: ejecutados en Postgres 18 limpio.
- Reglas probadas: transición válida, 409 por `estado_esperado`, motivo
  obligatorio, guarda evento→rol, idempotencia, rechazo de conformidad,
  cierre sin firma, cancelación desde `pendiente_conformidad`, historial
  inmutable y solapamiento de agenda.
