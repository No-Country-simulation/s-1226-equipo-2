# Render de PDFs — estilo original

Estos archivos reproducen el estilo de los PDFs del **9-dic-2026**
(portada, índice, tipografías, tablas y pie de página). Se recuperaron del
historial de la sesión que generó esos PDFs; no son una aproximación.

## Uso

```bash
./scripts/render-pdf.sh            # los dos documentos
./scripts/render-pdf.sh mvp        # solo FieldFlow-MVP.pdf
./scripts/render-pdf.sh referencia # solo FieldFlow-Referencia.pdf
```

Antes de reemplazar un PDF, la versión anterior se guarda en
`.backups/pdf/<nombre>-<fecha>.pdf`. El script retiene solo los **2 backups más
recientes** por documento. Las copias originales del 9-dic están en
`.backups/originales/` (fuera de git) como referencia de estilo.

Requisitos: `pandoc`, `node >= 22` y Chrome/Chromium. Si Chrome no está en el
PATH:

```bash
CHROME_PATH=/ruta/al/chrome ./scripts/render-pdf.sh
```

## Estilo (no cambiar sin aprobación)

- A4, márgenes: 16 mm arriba, 18 mm abajo, 15 mm izquierda/derecha.
- Portada: borde superior teal, título 33 pt (MVP 31 pt), subtítulo 15 pt (MVP 14 pt).
- Cuerpo: 10 pt (MVP 9.4 pt), `line-height` 1.5 (MVP 1.38), color `#1c2b33`.
- H2: 18 pt (MVP 14 pt) `#0f4c57`, con línea inferior `#d6e4e7`; en Referencia
  cada H2 arranca en página nueva.
- H3: 13 pt (MVP 12 pt) `#146b78`.
- Tablas: 8.5 pt (MVP 8 pt), cabecera `#0f6b78` con texto blanco.
- Código: 8.8 pt (MVP 8.6 pt), fondo `#eef2f4`.
- Pie: 8 px, `#5b6b73`, documento a la izquierda y `Página X de Y` a la derecha.

Los CSS usan la pila original (`DejaVu Sans`/`DejaVu Sans Mono`). En este equipo
DejaVu **no** está instalado, así que Chrome cae a Liberation Sans / Noto Sans,
que es lo que quedó embebido en los PDFs originales. Si algún día se instala
DejaVu, el render va a cambiar: verificá con `fc-match "DejaVu Sans"`.

## Diagramas

- `diagramas/diagrama-01..07.png`: diagramas de Referencia. Se generan desde
  los `.mmd` con el tema de `scripts/pdf/mermaid-config.json` (colores teal).
- `diagramas/mvp-diagrama-01.png`: diagrama de estados del MVP. Usa el tema
  **default** de Mermaid, igual que el PDF original (fue renderizado con
  mermaid.ink a 1800 px de ancho).

Para regenerar el diagrama del MVP:

```bash
node scripts/render-mvp-diagram.mjs
```

Para regenerar un diagrama de Referencia (ejemplo, el 04):

```bash
cat > /tmp/pp.json <<'JSON'
{"executablePath":"/ruta/al/chrome","args":["--no-sandbox","--disable-setuid-sandbox"]}
JSON
npx --yes @mermaid-js/mermaid-cli@11 \
  -p /tmp/pp.json -c scripts/pdf/mermaid-config.json \
  -i diagramas/diagrama-04.mmd -o diagramas/diagrama-04.png \
  -b white -w 1800 -s 3 -q
```

## Archivos

| Archivo | Para qué |
|---|---|
| `../render-pdf.sh` | Orquesta diagramas → Pandoc → Chrome y reemplaza los PDFs |
| `style.css` | Referencia |
| `style-mvp.css` | MVP |
| `map-existing.mjs` | Cambia los bloques Mermaid por las imágenes PNG |
| `pdf-cdp.mjs` | Imprime el HTML a PDF con Chrome (margen y pie originales) |
| `mermaid-config.json` | Tema de los diagramas de Referencia |
