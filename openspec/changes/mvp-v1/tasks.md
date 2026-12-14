# Tasks: mvp-v1

## 1. OpenSpec & governance
- [ ] 1.1 Revisar y ajustar `proposal.md`, `design.md` y specs del change `mvp-v1` contra `contract/openapi.yaml`, `Decisiones-MVP.md` y `FieldFlow-MVP.md`
- [ ] 1.2 Validar el change: `openspec validate mvp-v1 --strict` (resolver errores antes de implementar)

## 2. Scaffold `web/` (Next.js PWA)
- [ ] 2.1 Crear proyecto `web/` con Next.js 16 (App Router), TypeScript estricto, Tailwind CSS
- [ ] 2.2 Configurar lint/format/typecheck (`eslint`, `prettier`, `tsc --noEmit`) y scripts `pnpm`/`npm` según convención del repo
- [ ] 2.3 Definir estructura base: route groups `(auth)`, `(tecnico)`, `(admin)`, layouts, componentes compartidos y tokens de diseño iniciales (alineados a docs)

## 3. Supabase & base de datos (local o cloud según D20)
- [ ] 3.1 Crear proyecto Supabase (o usar local) y documentar pasos en README/update
- [ ] 3.2 Aplicar `contract/schema.sql` y `contract/seed.sql` en entorno limpio; verificar dataset demo
- [ ] 3.3 Configurar Storage bucket privado `evidencias` (políticas mínimas necesarias para demo)
- [ ] 3.4 Configurar Auth (email/password) y usuarios/roles de demo acordes al seed

## 4. Auth & acceso (spec: auth)
- [ ] 4.1 Integrar `@supabase/ssr` (browser/server clients) y manejo de cookies httpOnly
- [ ] 4.2 Implementar `middleware.ts` con refresh de sesión y protección de rutas por rol (`admin` | `tecnico`)
- [ ] 4.3 Implementar Login (UI + flujo) y `GET/POST` sesión según contrato (`/auth/login`, `/auth/logout`, `/auth/me`) o equivalente definido en `openapi.yaml`
- [ ] 4.4 Guardas en layouts `(tecnico)` y `(admin)` con redirecciones claras

## 5. API layer `/api/v1` (adaptadores)
- [ ] 5.1 Crear Route Handlers bajo `/api/v1` que mapeen a `contract/openapi.yaml`
- [ ] 5.2 Implementar adaptador `mock`: leer `contract/seed.json` (y estado en memoria si es necesario para demo) respetando reglas (409, motivo obligatorio, etc.)
- [ ] 5.3 Implementar adaptador `supabase`: conectar a Supabase (DB/RPC/Storage) respetando mismas reglas de negocio
- [ ] 5.4 Toggle `API_MODE=mock|supabase` (o equivalente) y documentar uso
- [ ] 5.5 Endpoint `GET /api/v1/health` (o el definido) para verificación

## 6. Técnico: “Mis OTs” y detalle (spec: ots-tecnico)
- [ ] 6.1 Implementar pantalla Login → redirección a Mis OTs según rol
- [ ] 6.2 Implementar **Mis OTs**: listado con filtros (`desde`, `hasta`, `estado`), prioridad, estado de sync (UI), consumo desde API/mock
- [ ] 6.3 Implementar **Detalle de OT**: datos completos + asignados + historial de estados
- [ ] 6.4 Implementar **Historial del equipo** (lectura) integrado en Detalle o sección dedicada
- [ ] 6.5 Implementar transiciones de campo del técnico: `iniciar_viaje`, `iniciar_trabajo`, `completar_trabajo` vía `POST /ots/{id}/transiciones` con `estado_esperado`, manejo de `409` y UX de error/conflicto
- [ ] 6.6 Asegurar que solo el dueño de ejecución puede ejecutar eventos de campo (UI + dependencia del backend/RLS)

## 7. Ejecución y conformidad (spec: ejecucion-conformidad)
- [ ] 7.1 Implementar pantalla/flujo **Ejecución**: cargar checklist (snapshot), editar respuestas, notas, mediciones, observaciones
- [ ] 7.2 Autosave local de borradores (IndexedDB) para checklist/notas/mediciones antes de sync completo (según diseño offline)
- [ ] 7.3 Implementar captura de fotos: selección/cámara, compresión (JPEG ≤ ~1280 px/lado), subida/registro según contrato (`evidencias`)
- [ ] 7.4 Implementar puerta a `pendiente_conformidad`: validar checklist 100% (N/A con justificación) + ≥1 nota/observación (cliente/UX + confiar en backend)
- [ ] 7.5 Implementar **Conformidad**: formulario (nombre, cargo, comentario, resultado), firma en canvas (PNG), envío `POST .../conformidad` (no cambia estado)
- [ ] 7.6 Mostrar resumen post-conformidad y estados resultantes (pendiente de finalización por admin)

## 8. Offline PWA (spec: offline-sync)
- [ ] 8.1 Configurar Service Worker (Serwist u opción elegida) para app shell y assets estáticos
- [ ] 8.2 Implementar cache de lectura en IndexedDB para OTs/detalles necesarios en campo (estrategia mínima definida)
- [ ] 8.3 Implementar **outbox**: encolar transiciones, updates de ejecución, evidencias (fotos) y datos de conformidad con `Idempotency-Key`, estados por ítem y reintentos con backoff
- [ ] 8.4 UI de sincronización: lista/indicadores de pendientes, errores, reintento manual
- [ ] 8.5 Política de conflicto 409: refrescar datos, mostrar mensaje y no perder evidencia local no enviada (definir comportamiento concreto)
- [ ] 8.6 Advertencia al salir si hay pendientes críticos (UX mínima)

## 9. Admin mínimo (spec: admin-ots)
- [ ] 9.1 Implementar rutas/layout admin protegidos (solo `admin`)
- [ ] 9.2 Implementar pantalla **OTs**: listado mínimo + flujo **crear OT** (según contrato)
- [ ] 9.3 Implementar **asignar técnico** con validación de solapamiento (feedback claro en UI)
- [ ] 9.4 Implementar **Detalle admin**: evidencia, firma, historial, acciones de gestión (`finalizar`, `cierre_sin_firma` con motivo, `rechazo_conformidad` si aplica, `reprogramar` con motivo, `cancelar` con motivo) y movimientos de agenda/asignación según contrato/RPC
- [ ] 9.5 Garantizar que admin no ejecuta eventos de campo reservados al técnico (según reglas)

## 10. Calidad, pruebas y documentación
- [ ] 10.1 Tests unitarios: lógica de máquina de estados (cliente/helpers), utilidades de outbox/idempotencia
- [ ] 10.2 Tests de contrato: validación contra `openapi.yaml` para adaptador mock (al menos flujos críticos)
- [ ] 10.3 E2E (Playwright u otro): flujo técnico feliz + modo offline básico en Android Chrome (cuando aplique) y flujo admin de cierre
- [ ] 10.4 Actualizar `README.md` (setup, env vars, cómo correr mock vs supabase, cómo aplicar schema/seed, demo)
- [ ] 10.5 Verificación final: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `openspec validate mvp-v1 --strict` y checklist de demo (FieldFlow-MVP §8)

## 11. Entrega / demo
- [ ] 11.1 Preparar dataset demo estable y guion de demo reproducible
- [ ] 11.2 Despliegue en Vercel + Supabase cloud (o documentar pasos) y prueba del flujo en dispositivo Android (PWA instalada)