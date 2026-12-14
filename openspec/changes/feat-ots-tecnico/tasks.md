# Tasks: feat-ots-tecnico

## 1. Data fetching & API client
- [ ] 1.1 Implementar cliente/fetcher para `/me/ots`, `/ots/{id}`, historial y transiciones según contrato
- [ ] 1.2 Definir tipos TS alineados a OpenAPI (o generación)

## 2. UI
- [ ] 2.1 Pantalla “Mis OTs” con filtros y estados (loading/empty/error)
- [ ] 2.2 Pantalla Detalle OT con toda la info clave + sección historial equipo
- [ ] 2.3 Acciones de transición (botones/flujo) con confirmación cuando aplique

## 3. Reglas de negocio en UI
- [ ] 3.1 Enviar `estado_esperado` en cada transición
- [ ] 3.2 Manejar `409` con UX de refresco y mensaje claro
- [ ] 3.3 Ocultar/deshabilitar transiciones no permitidas por rol/estado

## 4. Validación
- [ ] 4.1 Probar flujos: asignada→en_camino→en_ejecucion (hasta punto permitido)
- [ ] 4.2 Probar caso `409` (simulado o real)
- [ ] 4.3 Ejecutar `openspec validate feat-ots-tecnico --strict`