# Tasks: feat-backend-integration

## 1. Configuración y convenciones
- [ ] 1.1 Definir y documentar convención de `API_BASE_URL` (origen backend) y normalización de `/api/v1`; actualizar `web/.env.example` y `web/README.md`.
- [ ] 1.2 Ajustar `web/lib/api/config.ts` para exponer helpers de upstream (base URL remota resuelta) y mantener `API_MODE=mock|remote`.

## 2. Proxy remoto reutilizable
- [ ] 2.1 Implementar helper server-side de proxy remoto (método, query, headers `Cookie`/`Content-Type`/`Accept`/`Idempotency-Key`, body JSON y multipart/stream, propagación de `Set-Cookie` y status/body).
- [ ] 2.2 Normalizar errores de red/upstream a shape `{ codigo, mensaje }` sin enmascarar respuestas 4xx/5xx del backend.

## 3. Auth y sesión
- [ ] 3.1 Implementar `/api/v1/auth/login` en modo remoto (proxy a Java, propagar `Set-Cookie`, no firmar cookie HMAC local).
- [ ] 3.2 Implementar `/api/v1/auth/logout` y `/api/v1/auth/me` en modo remoto (reenviar cookie entrante, propagar respuesta).
- [ ] 3.3 Hacer `getSessionPerfil()`/sesión remote-aware para guards server-side (resolver perfil vía backend `/auth/me` en remoto; conservar HMAC en mock).
- [ ] 3.4 Verificar guardas/redirects por rol en `web/app/tecnico/layout.tsx` y `web/app/admin/(panel)/layout.tsx` con sesión remota.

## 4. Route handlers de dominio
- [ ] 4.1 Conectar `health` en modo remoto (comportamiento explícito y documentado).
- [ ] 4.2 Conectar rutas de OTs/técnico: `me/ots`, `ots` (GET/POST), `ots/[id]` (GET), `ots/[id]/transiciones` (POST).
- [ ] 4.3 Conectar `equipos/[id]/historial`.
- [ ] 4.4 Conectar ejecución/evidencia/conformidad: `ejecuciones/[ejecucionId]/evidencias` (multipart + `Idempotency-Key`) y `ejecuciones/[ejecucionId]/conformidad`.
- [ ] 4.5 Conectar rutas `sync/*` (`cambios`, `refrescar`, `reintentar`, `simular-conflicto`) según contrato/comportamiento actual.
- [ ] 4.6 Retirar/bypassear guardas `remote_no_implementado` donde corresponda, preservando modo mock.

## 5. Validación
- [ ] 5.1 Levantar backend (`docker compose up -d --build`) y correr smoke Bruno: `cd api && bru run --env local`.
- [ ] 5.2 Prueba manual E2E en web con `API_MODE=remote`: login admin/técnico, `/me`, lista/detalle OT, transición, ejecución, evidencia multipart, conformidad, logout y redirecciones por rol.
- [ ] 5.3 Verificar que `API_MODE=mock` sigue funcionando (login seed + flujos principales).
- [ ] 5.4 Ejecutar `npm run typecheck` y `npm run test` en `web/`.
- [ ] 5.5 Ejecutar `openspec validate feat-backend-integration --strict`.
