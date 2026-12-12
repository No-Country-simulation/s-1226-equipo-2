# FieldFlow — Documentación y contrato

Documentación de kickoff y artefactos de contrato para el MVP de FieldFlow
(gestión de operaciones técnicas en campo · simulación No Country).

**Estado: alcance v2 cerrado (2026-12-12).** Decisiones tomadas, contrato/esquema/seed
listos y frontend definido como **una sola PWA Next.js** con backend Supabase. Se
retira Flutter. Siguiente: OpenSpec `mvp-v1` + scaffold `web/` (Etapa 1, lun 14).

## Por dónde empezar

| Si quieres… | Lee |
|---|---|
| Entender el MVP en 10 minutos | `FieldFlow-MVP.md` (o el PDF) |
| Ver decisiones y alcance final | `Decisiones-MVP.md` |
| Implementar contra la API | `contract/openapi.yaml` |
| Montar Supabase | `contract/README.md` + `contract/schema.sql` + `contract/seed.sql` |
| Entender el porqué de una decisión | `docs/adr/` |
| Ver el análisis y los diagramas | `FieldFlow-Referencia.md` (o el PDF) |
| Saber qué falta para arrancar el lunes | `PENDIENTES-ALCANCE-V2.md` |
| Construir la PWA | `AGENTS.md` + `openspec/changes/mvp-v1/` + `design/` |

## Estructura

```
.
├── FieldFlow-MVP.md          # Kickoff corto (alcance, estados, demo, DoD)
├── FieldFlow-Referencia.md   # Análisis completo, DER, flujos, arquitectura
├── Decisiones-MVP.md         # D1–D26 cerradas + alcance v2
├── PENDIENTES-ALCANCE-V2.md  # Qué falta para arrancar (specs, diseño, tareas)
├── AGENTS.md                 # Constitución del proyecto (pendiente 13-dic)
├── openspec/                 # SDD: cambio mvp-v1 (pendiente 13-dic)
├── design/                   # Wireframes Pen.dev y tokens (pendiente 13-dic)
├── web/                      # PWA Next.js 16 + TypeScript + Tailwind (a crear lun 14)
├── contract/
│   ├── openapi.yaml          # Contrato OpenAPI 3.1 (fuente de verdad)
│   ├── schema.sql            # DDL Supabase + RLS + RPC de transición
│   ├── seed.sql / seed.json  # Dataset de demo estable
│   └── README.md             # Orden de aplicación y reglas
├── docs/adr/                 # 0001 contrato · 0002 auth · 0003 offline · 0004 storage · 0005 PWA
├── diagramas/                # 7 diagramas (Mermaid + PNG) + diagrama del MVP
├── scripts/                  # Pipeline de PDF (pandoc + Mermaid + Chrome)
└── *.pdf                     # Versiones imprimibles de los dos documentos
```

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
