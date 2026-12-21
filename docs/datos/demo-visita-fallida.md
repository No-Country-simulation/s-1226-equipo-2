# Escenario de demo: visita fallida y segunda visita (propuesta, DATOS-15)

- **Estado:** propuesta del analista; lo decide el equipo (pregunta abierta 3 de `openspec/changes/feat-datos/design.md`).
- **Origen de la idea:** la planificadora A de la investigación del estado del arte (`consolidacion-fuentes.md` §6.4).
- **Datos:** `docs/datos/scripts/escenario_visita_fallida.py`. No toca `contract/seed.json` y respeta el contrato 0.2.1, sin campos propuestos.

## Para qué

El guion actual (`FieldFlow-MVP.md` §8) muestra el camino feliz. En el campo, una visita puede fallar porque falta un repuesto, no hay acceso o hace falta un especialista. Este escenario muestra que FieldFlow conserva esa visita, su motivo y su evidencia (regla 7: reprogramar conserva la evidencia y abre una nueva ejecución), y que los indicadores lo reflejan.

## La OT del escenario

**OT-2026-0010**, correctiva de prioridad alta sobre la **Bomba hidráulica** de la Torre Norte del Hotel Aurora (equipo del seed que hoy no tiene OTs). Técnica: Andrea Ríos.

| Momento | Qué pasó |
|---|---|
| Hace dos días | El admin asigna la OT. |
| Ayer, 08:40–10:00 | Andrea va, empieza el trabajo, revisa la bomba (presión 3.1 bar) y encuentra el sello mecánico dañado. Toma una foto. Falta el repuesto. |
| Ayer, 10:00 | El admin reprograma con motivo: «Falta repuesto: sello mecánico de la bomba». La primera ejecución queda cerrada, con su nota y su foto. |
| Ayer, 16:30 | El admin confirma la nueva agenda: hoy de 14:00 a 16:00. |
| Hoy, en vivo | Andrea vuelve con el repuesto, termina el trabajo y el admin finaliza. |

La misma historia, en orden:

```mermaid
sequenceDiagram
    autonumber
    actor Admin
    actor Andrea as Andrea (técnica)
    participant App as FieldFlow
    Note over Admin,App: Hace dos días
    Admin->>App: asignar la OT-2026-0010 a Andrea
    Note over Admin,App: Ayer
    Andrea->>App: iniciar_viaje e iniciar_trabajo (visita 1)
    Andrea->>App: nota "sello mecánico dañado" y foto
    Admin->>App: reprogramar, motivo "falta repuesto"
    App-->>Andrea: la visita 1 queda cerrada con su evidencia
    Admin->>App: confirmar_agenda para hoy, 14:00 a 16:00
    Note over Admin,App: Hoy, en vivo
    Andrea->>App: iniciar_viaje e iniciar_trabajo (visita 2)
    Andrea->>App: checklist, 2 fotos, nota y medición
    Andrea->>App: conformidad con firma y completar_trabajo
    Admin->>App: finalizar
    App-->>Admin: K4 baja a 50 % y K7 muestra la visita fallida
```

## Pasos para la demo

Encajan con el guion del §8 sin reemplazarlo.

1. **Admin, lista de OTs:** la OT-2026-0010 aparece asignada para hoy, de 14:00 a 16:00.
2. **Admin, detalle:** el historial muestra la primera visita y la reprogramación con su motivo. La foto y la nota de ayer siguen ahí.
3. **Técnica, la OT en el teléfono:** Andrea lee la nota de la visita anterior y sabe que tiene que llevar el sello.
4. **En camino y en ejecución:** empieza dentro de la ventana.
5. **Ejecución:** checklist completo, 2 fotos (antes y después), nota y medición (presión 6.2 bar, frente a 3.1 de ayer).
6. **Conformidad:** conforme, con firma.
7. **Admin, finalizar.**
8. **Analista, indicadores antes y después** (tabla de abajo, calculada con `kpis_seed.py`).

## Cómo cambian los indicadores

| Indicador | Seed actual | Antes de la demo | Después de la demo |
|---|---|---|---|
| K1 expediente completo (estricta) | 0/1 = 0 % | 0/1 = 0 % | 1/2 = 50 % |
| K3 inicio dentro de la ventana | 2/2 = 100 % | 2/2 = 100 % | 3/3 = 100 % |
| K4 arreglo a la primera visita | 1/1 = 100 % | 1/1 = 100 % | 1/2 = 50 % |
| K5 visitas interrumpidas excluidas | 0 | 1 | 1 |
| K7 OTs reprogramadas | 0/3 = 0 % | 1/4 = 25 % | 1/4 = 25 % |

Lectura para el público: K4 baja porque la bomba necesitó dos visitas, y K7 dice por qué: una visita fallida por falta de repuesto. K1 sube porque la OT nueva sí tiene fotos; la OT-2026-0009 sigue sin ellas.

## Qué decir en cada punto

- **La visita fallida no se pierde:** queda en el historial con su motivo y su evidencia.
- **Con B-03**, el detalle mostraría las dos visitas una al lado de la otra; hoy el contrato solo expone la última ejecución, así que la primera se ve en el historial.
- **Con B-04**, el motivo sería un código y el Pareto de K7 saldría solo, sin leer textos.

## Para usarlo

```bash
python3 docs/datos/scripts/escenario_visita_fallida.py
```

Escribe en `docs/datos/datos-prueba/`:

- `escenario-visita-fallida.json`: solo los registros nuevos, en los dos momentos. Si el equipo aprueba el escenario, DATOS-06 los suma a `contract/seed.json`.
- `seed-demo-visita-fallida-antes.json` y `-despues.json`: el seed completo en cada momento.

**Cuidado con las fechas:** la OT usa la ventana relativa "hoy" y eventos con fecha fija, como la OT-2026-0002. Según `_meta.nota`, el mock solo pasa a "hoy" las fechas de la OT-2026-0001, así que conviene que también mueva las de la OT-2026-0010 (matriz, §5, hallazgo 1).
