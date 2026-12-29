# Design — FieldFlow MVP (v2)

Este directorio contiene la referencia de diseño del MVP (PWA Next.js).

## Archivo principal (pendiente de crear)

- `fieldflow.pen` — wireframes y sistema de diseño en **Pen.dev**.  
  **No se genera automáticamente** desde este repo; créalo en Pen.dev siguiendo el checklist de abajo y guarda el archivo aquí.

## Checklist de pantallas Must

### Técnico (mobile-first)
1. **Login**
2. **Mis OTs** — lista + filtros (rango fecha/desde-hasta, estado), prioridad visible, indicador de sync por ítem/lote
3. **Detalle de OT** — cliente, sede (dirección + referencia), equipo, tipo, prioridad, ventana, descripción, asignados, estado; acceso a **historial del equipo**
4. **Ejecución** — checklist (snapshot), notas/mediciones/observaciones, fotos con estados de carga/subida
5. **Conformidad** — resumen, firmante (nombre/cargo), comentario, resultado, firma en canvas
6. **Sync / panel** (o sección en Mis OTs) — pendientes, errores, reintento manual; estados visibles

### Admin (desktop-first)
1. **Login**
2. **OTs (gestión mínima)** — listado básico + **crear OT** + **asignar técnico** (feedback de solapamiento)
3. **Detalle admin** — evidencia (fotos/checklist/notas), conformidad/firma, historial de estados, acciones: `finalizar`, `cierre_sin_firma` (+motivo), `rechazo_conformidad` (si aplica), `reprogramar` (+motivo), `cancelar` (+motivo), movimientos agenda/asignación según contrato

## Tokens sugeridos (definir en `fieldflow.pen`)

- **Colores:** primario, secundario, éxito, advertencia, error, fondo, superficie, texto (primario/secundario).
- **Tipografía:** familia principal (sans), escala (títulos, cuerpo, captions).
- **Espaciado/radio:** escala consistente (4/8/12/16…) y radios (botones/cards).
- **Estados de sync (UI):** mapear visualmente a `guardado_local`, `pendiente`, `sincronizando`, `sincronizado`, `error`.

## Flujos clave a reflejar (anotaciones en wireframes)

- **Offline:** lectura cacheada → captura local → outbox → sincroniza; mostrar pendientes.
- **Conflicto `409` (`estado_esperado`):** mensaje claro, refrescar detalle, no perder evidencia local no enviada.
- **Salida con pendientes críticos:** advertir antes de cerrar sesión/salir de flujo crítico.
- **Puertas de negocio (MVP):**
  - `completar_trabajo`: checklist 100% (ítems `N/A` con justificación) + ≥1 nota/observación.
  - Conformidad registra dato y **no cambia estado**; admin finaliza (`finalizar` / `cierre_sin_firma`).

## Relación con otros artefactos

- Contrato API: `../contract/openapi.yaml`
- Decisiones: `../Decisiones-MVP.md` (D1–D26)
- Alcance y pantallas: `../FieldFlow-MVP.md`, `../FieldFlow-Referencia.md`
- OpenSpec: `../openspec/changes/archive/2026-12-29-mvp-v1/design.md` (debe reflejar decisiones finales del diseño)

## Criterio de salida del Paso 2

- `fieldflow.pen` existe con las pantallas Must y tokens definidos.
- Flujos clave anotados.
- Si hubo cambios respecto a `openspec/changes/archive/2026-12-29-mvp-v1/design.md`, actualizar ese archivo para mantener coherencia.