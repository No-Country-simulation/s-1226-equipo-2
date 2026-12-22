# Tasks: feat-foundations

## 1. Scaffold `web/` (hecho 2026-12-19)
- [x] 1.1 Crear `web/` con Next.js 16 (App Router), TypeScript estricto, Tailwind CSS
- [x] 1.2 Configurar scripts: `dev`, `build`, `start`, `lint`, `typecheck`, `test`
- [x] 1.3 Crear estructura base: `app/(auth)`, `app/(tecnico)`, `app/(admin)`, layouts placeholders
- [x] 1.4 Configurar `.env.example` / documentación de env vars (`API_MODE`, `API_BASE_URL`, `FF_SESSION_SECRET`)
- [x] 1.5 Verificar `npm run typecheck`, `npm run lint` y `npm run build`

## 2. API `/api/v1` mínima 
- [x] 2.1 Implementar `GET /api/v1/health` (respuesta OK)
- [x] 2.2 Implementar adaptador `mock` que lea `contract/seed.json` (definir estrategia de carga de archivo)
- [x] 2.3 Implementar switch `API_MODE=mock|remote` (si `remote` no está listo, responder error claro o no exponer rutas aún)
- [ ] 2.4 (Opcional pero recomendado) Añadir un endpoint mock de ejemplo alineado a contrato para validar el patrón (ej. listado mínimo) — documentar decisión

## 3. Validación (pendiente)
- [x] 3.1 Verificar `GET /api/v1/health` en local
- [x] 3.2 Verificar que con `API_MODE=mock` el adaptador lee seed correctamente
- [x] 3.3 Verificar `npm run lint`, `npm run typecheck`, `npm test`
- [x] 3.4 Ejecutar `openspec validate feat-foundations --strict`
