#!/usr/bin/env bash
#
# Regenera los PDFs de FieldFlow con el estilo original (9-dic-2026):
# portada + índice, Liberation Sans / Noto Sans, A4, márgenes 16/18/15/15 mm
# y pie "documento · Página X de Y".
#
# Uso:
#   ./scripts/render-pdf.sh            # regenera los dos
#   ./scripts/render-pdf.sh mvp        # solo FieldFlow-MVP.pdf
#   ./scripts/render-pdf.sh referencia # solo FieldFlow-Referencia.pdf
#
# Requisitos: pandoc, node >= 22 (WebSocket global) y Chrome/Chromium.
# Si Chrome no está en el PATH, definí CHROME_PATH:
#   CHROME_PATH=/ruta/al/chrome ./scripts/render-pdf.sh
#
# La fecha de portada se puede cambiar sin tocar el estilo:
#   DOC_DATE="10 de diciembre de 2026" ./scripts/render-pdf.sh

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DOC="${1:-all}"
DOC_DATE="${DOC_DATE:-10 de diciembre de 2026}"

if ! command -v pandoc >/dev/null 2>&1; then
  echo "Falta pandoc. Instalalo con: sudo dnf install pandoc" >&2
  exit 1
fi
if ! command -v node >/dev/null 2>&1; then
  echo "Falta node (>= 22)." >&2
  exit 1
fi
if ! command -v pdfinfo >/dev/null 2>&1; then
  echo "Falta pdfinfo (poppler-utils); se usa para validar la salida." >&2
  exit 1
fi

BUILD="$(mktemp -d "${TMPDIR:-/tmp}/ff-pdf-XXXXXX")"
trap 'rm -rf "$BUILD"' EXIT

# Guarda la versión anterior antes de reemplazarla (nunca se pierde un PDF).
install_pdf() {
  local tmp="$1"
  local dest="$2"
  local backup_dir="$ROOT/.backups/pdf"

  pdfinfo "$tmp" >/dev/null
  mkdir -p "$backup_dir"
  if [ -f "$dest" ]; then
    local base
    base="$(basename "$dest" .pdf)"
    cp -f "$dest" "$backup_dir/$base-$(date +%Y%m%d-%H%M%S).pdf"
    # Retiene sólo los 2 backups más recientes de este documento.
    find "$backup_dir" -maxdepth 1 -name "$base-*.pdf" -printf '%T@ %p\n' \
      | sort -rn | tail -n +3 | cut -d' ' -f2- | xargs -r rm -f
  fi
  mv -f "$tmp" "$dest"
  echo "OK: $dest"
}

render_referencia() {
  local tmp="$BUILD/FieldFlow-Referencia.pdf"

  if [ ! -f "$ROOT/diagramas/diagrama-07.png" ]; then
    echo "Faltan diagramas en $ROOT/diagramas (se esperan diagrama-01..07.png)." >&2
    exit 1
  fi

  node "$ROOT/scripts/pdf/map-existing.mjs" \
    "$ROOT/FieldFlow-Referencia.md" \
    "$ROOT/diagramas" \
    "$BUILD/print-referencia.md"

  pandoc "$BUILD/print-referencia.md" \
    -f markdown+pipe_tables+fenced_divs -t html5 --standalone \
    --toc --toc-depth=3 \
    --metadata title="FieldFlow — Referencia técnica" \
    --metadata subtitle="Sistema de Gestión de Operaciones Técnicas en Campo" \
    --metadata author="Equipo FieldFlow · Simulación No Country" \
    --metadata date="$DOC_DATE" \
    --metadata toc-title="Contenido" \
    --metadata lang=es \
    --css "$ROOT/scripts/pdf/style.css" \
    -o "$BUILD/referencia.html"

  node "$ROOT/scripts/pdf/pdf-cdp.mjs" \
    "$BUILD/referencia.html" "$tmp" "FieldFlow — Referencia técnica"

  install_pdf "$tmp" "$ROOT/FieldFlow-Referencia.pdf"
}

render_mvp() {
  local tmp="$BUILD/FieldFlow-MVP.pdf"

  if [ ! -f "$ROOT/diagramas/mvp-diagrama-01.png" ]; then
    echo "Falta diagramas/mvp-diagrama-01.png (diagrama de estados del MVP)." >&2
    exit 1
  fi

  # map-existing espera diagrama-01.png; el diagrama del MVP vive aparte
  # porque usa el tema default de Mermaid (igual que el PDF original).
  mkdir -p "$BUILD/mvp-diagramas"
  ln -sf "$ROOT/diagramas/mvp-diagrama-01.png" "$BUILD/mvp-diagramas/diagrama-01.png"

  node "$ROOT/scripts/pdf/map-existing.mjs" \
    "$ROOT/FieldFlow-MVP.md" \
    "$BUILD/mvp-diagramas" \
    "$BUILD/print-mvp.md"

  pandoc "$BUILD/print-mvp.md" \
    -f markdown+pipe_tables+fenced_divs -t html5 --standalone \
    --metadata title="FieldFlow — MVP (Kickoff)" \
    --metadata subtitle="Sistema de Gestión de Operaciones Técnicas en Campo · Mobile + Web · 4 semanas" \
    --metadata author="Equipo FieldFlow · Simulación No Country" \
    --metadata date="$DOC_DATE" \
    --metadata lang=es \
    --css "$ROOT/scripts/pdf/style-mvp.css" \
    -o "$BUILD/mvp.html"

  node "$ROOT/scripts/pdf/pdf-cdp.mjs" \
    "$BUILD/mvp.html" "$tmp" "FieldFlow — MVP (Kickoff)"

  install_pdf "$tmp" "$ROOT/FieldFlow-MVP.pdf"
}

case "$DOC" in
  all)
    render_referencia
    render_mvp
    ;;
  referencia)
    render_referencia
    ;;
  mvp)
    render_mvp
    ;;
  *)
    echo "Uso: $0 [all|mvp|referencia]" >&2
    exit 1
    ;;
esac
