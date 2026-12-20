# Tasks: mvp-v1

> Alcance actual (2026-12-19): backend Java + front demo con mocks. Las tareas de
> Supabase y de offline real quedan **diferidas**; ver ADR-0006.

## 1. OpenSpec & governance
- [x] 1.1 Revisar y ajustar `proposal.md`, `design.md` y specs del change `mvp-v1` contra `contract/openapi.yaml`, `Decisiones-MVP.md` y `FieldFlow-MVP.md`
- [ ] 1.2 Validar el change: `openspec validate mvp-v1 --strict` (resolver errores antes de implementar)

## 2. Scaffold `web/` (hecho)
- [x] 2.1 Crear proyecto `web/` con Next.js 16 (App Router), TypeScript estricto, Tailwind CSS
- [x] 2.2 Configurar lint/format/typecheck (`eslint`, `tsc --noEmit`) y scripts `npm`
- [x] 2.3 Definir estructura base: route groups `(auth)`, `(tecnico)`, `(admin)`, layouts placeholders y tokens de diseño iniciales (alineados a `design/fieldflow.pen`)
- [x] 2.4 Documentar setup y variables de entorno en `web/README.md`

## 3. Supabase y base de datos (diferido)
- [ ] 3.1 (Diferido) Crear proyecto Supabase y documentar pasos
- [ ] 3.2 (Diferido) Aplicar `contract/schema.sql` y `contract/seed.sql`
- [ ] 3.3 (Diferido) Configurar Storage bucket privado `evidencias`
- [ ] 3.4 (Diferido) Configurar Auth y usuarios/roles de demo (hoy se simulan desde `seed.json`)

## 4. Auth & acceso (spec: auth)
- [ ] 4.1 Implementar sesión por cookie httpOnly firmada desde `mock` (sin `@supabase/ssr`)
- [ ] 4.2 Implementar guardas por rol en layouts `(tecnico)` y `(admin)`
- [ ] 4.3 Implementar Login (UI + flujo) y `/auth/login`, `/auth/logout`, `/auth/me`
- [ ] 4.4 Redirección por rol y manejo de sesión inválida

## 5. API layer `/api/v1` (adaptadores)
- [ ] 5.1 Crear Route Handlers bajo `/api/v1` que mapeen a `contract/openapi.yaml` (0.2.1)
- [ ] 5.2 Implementar adaptador `mock`: leer `contract/seed.json` y mantener estado en memoria respetando reglas (409, motivo, dueño, puertas, idempotencia)
- [ ] 5.3 Implementar adaptador `remote`: reenviar al backend Java en `API_BASE_URL` (cuando esté disponible)
- [ ] 5.4 Toggle `API_MODE=mock|remote` documentado en `web/README.md`
- [ ] 5.5 Endpoint `GET /api/v1/health` para verificación

## 6. Técnico: “Mis OTs” y detalle (spec: ots-tecnico)
- [ ] 6.1 Implementar pantalla Login → redirección a Mis OTs según rol
- [ ] 6.2 Implementar **Mis OTs**: filtros (`desde`, `hasta`, `estado`), prioridad, estado y sync visual (UI)
- [ ] 6.3 Implementar **Detalle de OT**: datos completos + asignados + historial de estados
- [ ] 6.4 Implementar **Historial del equipo** (lectura) integrado en Detalle
- [ ] 6.5 Implementar transiciones de campo `iniciar_viaje`, `iniciar_trabajo`, `completar_trabajo` con `estado_esperado` y manejo de `409` (incluido `?simular409=1`)
- [ ] 6.6 Asegurar que solo el dueño de la ejecución puede ejecutar eventos de campo

## 7. Ejecución y conformidad (spec: ejecucion-conformidad)
- [ ] 7.1 Implementar pantalla **Ejecución**: checklist (snapshot), notas, mediciones, observaciones
- [ ] 7.2 Marcar "Guardado local" en la UI (autosave real con IndexedDB queda diferido)
- [ ] 7.3 Implementar fotos con previsualización local y estados de carga (compresión/Storage diferidos)
- [ ] 7.4 Implementar puerta a `pendiente_conformidad`: checklist 100% (N/A justificado) + ≥1 nota/observación
- [ ] 7.5 Implementar **Conformidad**: formulario + firma en canvas + envío a `POST .../conformidad` (no cambia estado)
- [ ] 7.6 Mostrar resumen post-conformidad y estados resultantes

## 8. Sincronización visible (spec: offline-sync, alcance demo)
- [ ] 8.1 Implementar **panel T6**: pendientes, errores y reintento manual simulado
- [ ] 8.2 Mostrar estados `guardado_local | pendiente | sincronizando | sincronizado | error` en la UI
- [ ] 8.3 Implementar política de conflicto `409`: refrescar detalle y conservar borradores locales
- [ ] 8.4 Implementar advertencia al salir si hay pendientes críticos
- [ ] 8.5 (Diferido) Service Worker, cache IndexedDB y outbox real con `Idempotency-Key`

## 9. Admin mínimo (spec: admin-ots)
- [ ] 9.1 Implementar rutas/layout admin protegidos (solo `admin`)
- [ ] 9.2 Implementar pantalla **OTs**: listado `GET /ots` + flujo **crear OT**
- [ ] 9.3 Implementar **asignar técnico** con validación de solapamiento (feedback claro en UI)
- [ ] 9.4 Implementar **Detalle admin**: evidencia, firma, historial y acciones de gestión con motivos
- [ ] 9.5 Garantizar que admin no ejecuta eventos de campo reservados al técnico

## 10. Calidad, pruebas y documentación
- [ ] 10.1 Tests unitarios: reglas del mock (transiciones, puertas, idempotencia)
- [ ] 10.2 Tests de contrato: respuestas del mock contra `openapi.yaml` (flujos críticos)
- [ ] 10.3 E2E opcional: flujo técnico feliz + cierre admin
- [ ] 10.4 `web/README.md` con setup, env vars y guion de demo
- [ ] 10.5 Verificación final: `npm run lint`, `npm run typecheck`, `npm test`, `openspec validate mvp-v1 --strict`

## 11. Entrega / demo
- [ ] 11.1 Dataset demo estable (ya existe en `contract/seed.json`) y guion reproducible
- [ ] 11.2 Preparar demo en local y documentar cómo apuntar al backend Java (`API_MODE=remote`)
