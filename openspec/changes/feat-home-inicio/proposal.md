# Proposal

## Why

La ruta raíz `/` (`web/app/page.tsx`) muestra actualmente una pantalla provisoria de desarrollo ("Frontend listo, pantallas en desarrollo") que lista changes internos de OpenSpec en lugar de ofrecer un punto de entrada operativo acorde al producto. Reemplazarla con la bienvenida operativa diseñada en `design/fieldflow.pen` (`0 Inicio` y `0 Inicio Desktop`) brinda a técnicos y administradores una entrada clara, minimalista y alineada visualmente con el resto del MVP.

## What Changes

- Reemplazar la vista provisoria de `web/app/page.tsx` por la página de bienvenida operativa de FieldFlow (`/`) basada en `design/fieldflow.pen` (`0 Inicio` mobile-first y `0 Inicio Desktop`).
- Mostrar identidad de marca `FieldFlow`, subtítulo operativo y descripción breve de la aplicación sin estética de landing comercial.
- Incorporar el CTA principal **"Iniciar sesión"** enlazado a `/login` y el enlace secundario **"Soy administrador →"** enlazado a `/admin/login`.
- Incorporar la sección compacta **"FLUJO OPERATIVO"** con las 3 tarjetas del flujo: **01 Asignación**, **02 Ejecución en campo** y **03 Conformidad**.
- Incluir el pie discreto de entorno demo (`ENTORNO DEMO · API_MODE=mock · datos de seed.json` y versión `v0.1.0`) usando `font-ff-data`.
- Incorporar `lucide-react` en `web/package.json` para renderizar los iconos definidos en el diseño (`MapPinCheckInside`, `UserCheck`, `Wrench`, `PenLine`, `ArrowRight`), reutilizando los tokens existentes de `web/app/globals.css`.

## Capabilities

### New Capabilities
- `home-inicio`: Página pública de bienvenida operativa en `/` con identidad FieldFlow, acceso a los flujos de autenticación por rol (`/login` y `/admin/login`), resumen en 3 pasos del flujo operativo y pie de estado del entorno demo, con diseño responsive mobile-first y desktop.

### Modified Capabilities
<!-- Sin cambios de requisitos en specs existentes (auth y foundations mantienen su comportamiento actual). -->

## Impact

- **Código afectado**: `web/app/page.tsx` (reemplazo completo de la vista provisoria) y `web/package.json` / `web/package-lock.json` (alta de `lucide-react`).
- **Estilos y diseño**: Reutiliza `web/app/globals.css` (`ff-bg`, `ff-surface`, `ff-surface-muted`, `ff-primary`, `ff-primary-soft`, `ff-border`, `ff-text`, `ff-text-muted`, `ff-warning`, `font-ff-sans`, `font-ff-data`) y sigue `design/fieldflow.pen` (`0 Inicio`, `0 Inicio Desktop`).
- **APIs / Backend / Auth**: Sin cambios en `/api/v1/*`, cookie `fieldflow_session` ni lógica de autenticación existente en `/login` y `/admin/login`.
- **Verificación**: Revisión de `npm run lint`, `npm run typecheck`, `npm run build` y prueba/verificación de renderizado en `web/`.
