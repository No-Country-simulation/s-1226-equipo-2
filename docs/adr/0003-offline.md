# ADR-0003 — Offline de MVP: cache + autosave + outbox en la PWA

- **Estado:** aceptada; **diferida en la entrega demo** (ver ADR-0006)
- **Fecha:** 2026-12-12
- **Decisión relacionada:** D6, D14, D18

> Nota (2026-12-19): la demo muestra solo los estados de sincronización y el
> panel T6 con datos simulados. No se implementan Service Worker, IndexedDB ni
> outbox reales en esta entrega; la decisión completa sigue vigente para la fase
> posterior de desarrollo.

## Contexto

La demo exige modo avión: abrir la OT, ejecutar y firmar sin señal, y sincronizar
al volver la red. El documento original advierte que un sync completo consume todo
el tiempo del MVP. La entrega es una PWA en el navegador, no una app nativa, así
que no hay SQLite ni Background Sync universal.

## Decisión

Nivel de offline del MVP:

1. **App shell cacheado** por un **service worker** (Serwist): HTML de shell,
   JS, CSS, fuentes e iconos. Nunca HTML autenticado ni respuestas de API.
2. **Cache de lectura** de las OTs asignadas y su contexto en **IndexedDB** (`idb`),
   segmentado por usuario.
3. **Autosave local** de checklist, notas, mediciones y conformidad en IndexedDB.
4. **Outbox** de comandos (transiciones, evidencias, conformidad) con
   `Idempotency-Key`, backoff y estado visible: `guardado_local`, `enviando`,
   `sincronizado`, `error`.
5. **Fotos y firma** como Blob en IndexedDB; se suben a Storage al recuperar red y
   solo entonces se confirma la referencia.

Queda **fuera**: delta sync (`GET /sync/cambios`), resolución automática de
conflictos y merge de ediciones concurrentes.

Cuando el servidor responde `409`, la PWA marca la OT como “requiere
reconciliación” y muestra el estado actual; no intenta resolver sola.

## Consecuencias

- La fuente de verdad local es IndexedDB hasta que el comando se confirma.
- Los timestamps de negocio los pone el backend; el dispositivo solo registra el
  momento de captura para mostrar.
- El outbox debe ser testeable con un reloj y almacenamiento simulados.
- Al hacer logout se limpian IndexedDB y las caches del service worker del usuario.
- **Límite aceptado:** en iOS no hay Background Sync y el storage puede purgarse;
  la demo de modo avión se hace en **Android Chrome** con la PWA instalada.
