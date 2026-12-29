# Design

## Context

Actualmente `web/app/page.tsx` es un Server Component estático sin dependencias externas ni llamadas a `/api/v1/*`, estilizado con Tailwind v4 (`@theme` en `web/app/globals.css`) y fuentes `DM Sans` (`font-ff-sans`) e `IBM Plex Mono` (`font-ff-data`) configuradas en `web/app/layout.tsx`.

El diseño visual objetivo ya está definido en `design/fieldflow.pen` en dos frames:
- `0 Inicio` (390×844): layout vertical mobile-first con header (`FieldFlow` + chip `/`), bloque de bienvenida, CTA de ancho completo `/login`, enlace secundario `/admin/login`, 3 tarjetas horizontales apiladas (`01 Asignación`, `02 Ejecución en campo`, `03 Conformidad`) y pie demo.
- `0 Inicio Desktop` (1440×900): barra superior de `72px` (`FieldFlow` + chip `PWA · MVP`), contenido centrado (`max-w-[1024px]`), CTA en línea junto al enlace admin, 3 tarjetas en grilla de 3 columnas de altura uniforme (`grid-cols-1 md:grid-cols-3`) y pie demo horizontal.

Actualmente `web/package.json` no incluye `lucide-react` (los iconos previos en `web/app/_components/login-form.tsx` eran SVGs inline).

## Goals / Non-Goals

**Goals:**
- Implementar `/` en `web/app/page.tsx` manteniendo fidelidad estructural y tipográfica con `design/fieldflow.pen` (`0 Inicio` y `0 Inicio Desktop`).
- Mantener la página pública libre de llamadas de red, cookies obligatorias o estado cliente innecesario.
- Usar exclusivamente tokens existentes de `web/app/globals.css` (`ff-bg`, `ff-surface`, `ff-surface-muted`, `ff-primary`, `ff-primary-soft`, `ff-border`, `ff-text`, `ff-text-muted`, `ff-warning`, `font-ff-sans`, `font-ff-data`).
- Usar `lucide-react` para los iconos del layout y tarjetas.

**Non-Goals:**
- Modificar `web/app/globals.css`, `web/app/layout.tsx`, `/login`, `/admin/login` o la lógica de sesión.
- Redireccionar automáticamente desde `/` cuando existe una sesión activa (la ruta raíz sigue siendo pública y accesible).
- Leer `API_MODE` dinámicamente en tiempo de ejecución si eso forzara renderizado dinámico innecesario, ni exponer datos reales de `contract/seed.json`.

## Decisions

### 1. Server Component estático sin `"use client"`
`web/app/page.tsx` no requiere interactividad local (formularios, modales ni estado). Se implementa como Server Component estático usando `next/link` (`Link`) para `/login` y `/admin/login`.
- *Alternativa considerada*: Client Component o redirección condicional leyendo `getSessionPerfil()` en servidor. Se descartó porque `/` debe funcionar offline/pre-renderizada sin depender de sesión y mantener explícito el acceso a `/login` o `/admin/login`.

### 2. Instalación de `lucide-react` para iconografía
Se agrega `lucide-react` a `web/package.json` para renderizar `MapPinCheckInside`, `UserCheck`, `Wrench`, `PenLine` y `ArrowRight`, coincidiendo directamente con los nodos `icon` (`library: "lucide"`) definidos en `design/fieldflow.pen`.
- *Alternativa considerada*: Copiar SVGs inline como en `web/app/_components/login-form.tsx`. Se descartó por requerimiento explícito de usar `lucide-react` y mantener consistencia con la guía `.pen → código`. No se modifica `login-form.tsx` en este change.

### 3. Estructura responsive en un solo árbol JSX mobile-first
Se utiliza un único layout flex columna (`flex min-h-screen flex-col bg-ff-bg font-ff-sans text-ff-text`) con tres regiones semánticas:
1. `<header>` (`bg-ff-surface border-b border-ff-border`): marca `FieldFlow` con `BrandMark` (`32×32`, `rounded-lg`, `bg-ff-primary`) y chip monoespaciado derecho (`/` en móvil, `PWA · MVP` en `md+`).
2. `<main>` (`flex-1 flex items-center`): contenedor `mx-auto w-full max-w-[1024px]` con padding adaptable (`px-6 py-6 md:px-16 md:py-10`), intro (`max-w-[680px]`), fila CTA (`flex-col items-center gap-3 sm:flex-row sm:gap-5`) con `<Link href="/login">` (`w-full sm:w-[200px] h-12 bg-ff-primary hover:bg-ff-primary/90`) y `<Link href="/admin/login">`, y grilla del flujo (`grid grid-cols-1 gap-2.5 md:grid-cols-3 md:gap-5`).
3. `<footer>` (`border-t border-ff-border bg-ff-surface`): indicador `ff-warning` + `ENTORNO DEMO · API_MODE=mock · datos de seed.json` y versión `FieldFlow PWA · v0.1.0` (`MVP v0.1.0` en móvil).
- *Alternativa considerada*: Renderizar dos bloques separados (`md:hidden` / `hidden md:block`). Se descartó para evitar duplicación de contenido y preservar accesibilidad y semántica única.

### 4. Uso de tokens existentes sin modificar `globals.css`
Para estados interactivos del botón primario se usa `hover:bg-ff-primary/90` y `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ff-primary`, evitando añadir nuevos tokens CSS fuera del alcance.

## Risks / Trade-offs

- **Cambio en `web/package.json` al instalar `lucide-react`** → Ejecutar `npm install lucide-react` dentro de `web/` y verificar `npm run typecheck`, `npm run lint` y `npm run build` para confirmar compatibilidad con React 19 / Next.js 16.
- **Deriva visual entre diseño mobile/desktop y código** → Contrastar los textos, tamaños, espaciados y colores contra `design/fieldflow.pen` (`0 Inicio` y `0 Inicio Desktop`) y verificar sin overflow horizontal en 390px y 1440px.
