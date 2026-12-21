# Memoria técnica: Chiller · Carrier 30RB (SY-CHI-1028)

> Prototipo con datos SINTÉTICOS (DATOS-08). Generado con `docs/datos/scripts/memoria_tecnica.py`.

- **Dónde:** Conjunto Etapa 1, Bogotá · cliente Residencial Los Cerezos
- **Criticidad:** alta · **estado actual:** operativo · **último cierre:** 2026-11-21
- **OTs:** 6 (4 correctivo, 2 preventivo); abiertas: ninguna

## Qué revisar antes de la próxima visita

- La falla «ruido en el compresor» se repitió 2 veces: conviene buscar la causa de fondo antes de la próxima visita.
- Se intervino «compresor» 3 veces: llevar el repuesto y revisar por qué se desgasta.
- Se intervino «válvula de expansión» 2 veces: llevar el repuesto y revisar por qué se desgasta.
- Hubo visitas fallidas por falta de repuesto: confirmar el repuesto antes de agendar.
- Carlos Méndez es quien más conoce este equipo (2 visitas).
- Última observación del cliente: «Responsable no estaba en sitio» (OT-2026-1044).

## Fallas, componentes y técnicos

- **Síntomas reportados:** ruido en el compresor (2), alta presión de condensación (1), no enfría (1)
- **Componentes intervenidos:** compresor (3), válvula de expansión (2), condensador (1)
- **Técnicos que lo atendieron:** Carlos Méndez (2), Andrea Ríos (2), Luis Herrera (2), Marcela Gómez (1), Julián Castro (1), Paola Duarte (1)
- **Motivos de reprogramación:** cambio prioridad (1), falta repuesto (1)
- **OTs vinculadas (B-06):** OT-2026-1044 es hallazgo de OT-2026-1021

## Mediciones

| Medición | Lecturas | Primera | Última | Mín. | Máx. |
|---|---|---|---|---|---|
| Temperatura de agua helada (°C) | 5 | 9.4 (2026-09-26) | 7.6 (2026-11-20) | 6.9 | 9.4 |
| Horómetro (h) | 3 | 2235 (2026-10-09) | 2657 (2026-11-20) | 2235 | 2657 |

## Línea de tiempo de visitas

| Fecha | OT | Tipo | Técnico | Componente y acción | Conformidad |
|---|---|---|---|---|---|
| 2026-09-26 | OT-2026-1013 | correctivo | Marcela Gómez | condensador (limpieza) | conforme |
| 2026-10-06 | OT-2026-1023 | correctivo | Andrea Ríos | válvula de expansión (ajuste) | no conforme |
| 2026-10-07 | OT-2026-1023 | correctivo | Andrea Ríos | válvula de expansión (ajuste) | conforme |
| 2026-10-09 | OT-2026-1021 | preventivo | Carlos Méndez | — | no conforme |
| 2026-10-10 | OT-2026-1021 | preventivo | Carlos Méndez | — | conforme |
| 2026-10-14 | OT-2026-1044 | correctivo | Julián Castro | compresor (revisión) | sin firma |
| 2026-11-13 | OT-2026-1087 | correctivo | Paola Duarte | compresor (sin acción) | en curso o interrumpida |
| 2026-11-20 | OT-2026-1087 | correctivo | Luis Herrera | compresor (revisión) | conforme |
| 2026-11-20 | OT-2026-1091 | preventivo | Luis Herrera | — | conforme |
