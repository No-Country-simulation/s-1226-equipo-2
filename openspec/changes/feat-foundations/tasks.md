# Tasks: feat-foundations

## 1. Supabase demo (documentado y aplicado)
- [ ] 1.1 Crear proyecto Supabase (cloud o local) y registrar variables de entorno necesarias
- [ ] 1.2 Aplicar `contract/schema.sql` en entorno limpio
- [ ] 1.3 Aplicar `contract/seed.sql` (y verificar consistencia con `contract/seed.json`)
- [ ] 1.4 Crear/configurar usuarios Auth demo (roles `admin`/`tecnico`) y perfiles asociados
- [ ] 1.5 Crear bucket privado `evidencias` con políticas mínimas para demo
- [ ] 1.6 Documentar pasos y credenciales demo en `README.md` o `contract/README.md` (según convención)

## 2. Scaffold `web/`
- [ ] 2.1 Crear `web/` con Next.js 16 (App Router), TypeScript estricto, Tailwind CSS
- [ ] 2.2 Configurar scripts: `dev`, `build`, `lint`, `typecheck`, `test` (mínimo viable)
- [ ] 2.3 Crear estructura base: `app/(auth)`, `app/(tecnico)`, `app/(admin)`, layouts placeholders
- [ ] 2.4 Configurar `.env.example` / documentación de env vars para Supabase y `API_MODE`

## 3. API `/api/v1` mínima
- [ ] 3.1 Implementar `GET /api/v1/health` (respuesta OK)
- [ ] 3.2 Implementar adaptador `mock` que lea `contract/seed.json` (definir estrategia de carga de archivo)
- [ ] 3.3 Implementar switch `API_MODE=mock|supabase` (si `supabase` no está listo, responder error claro o no implementar rutas aún)
- [ ] 3.4 (Opcional pero recomendado) Añadir un endpoint mock de ejemplo alineado a contrato para validar el patrón (ej. listado mínimo) — documentar decisión

## 4. Validación
- [ ] 4.1 `pnpm -C web lint` (o comando equivalente) pasa
- [ ] 4.2 `pnpm -C web typecheck` pasa
- [ ] 4.3 Verificar `GET /api/v1/health` en local
- [ ] 4.4 Verificar que con `API_MODE=mock` el adaptador lee seed correctamente
- [ ] 4.5 Actualizar `README.md` con “cómo levantar web + Supabase demo + mock”
- [ ] 4.6 Ejecutar `openspec validate feat-foundations --strict`