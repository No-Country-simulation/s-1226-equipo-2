import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/*
 * Regenera diagramas/mvp-diagrama-01.png desde el primer bloque Mermaid de
 * FieldFlow-MVP.md, con el tema default y 1800 px de ancho (igual que el PNG
 * original). Usa mermaid.ink, por lo que requiere conexión a internet.
 */

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const mdPath = path.join(root, 'FieldFlow-MVP.md');
const outPath = path.join(root, 'diagramas', 'mvp-diagrama-01.png');

const md = fs.readFileSync(mdPath, 'utf8');
const match = md.match(/```mermaid\r?\n([\s\S]*?)```/);
if (!match) {
  console.error('No se encontró ningún bloque Mermaid en', mdPath);
  process.exit(1);
}

const code = match[1].trim();
const encoded = Buffer.from(code, 'utf8')
  .toString('base64')
  .replace(/\+/g, '-')
  .replace(/\//g, '_')
  .replace(/=+$/, '');

const url = `https://mermaid.ink/img/${encoded}?type=png&bgColor=FFFFFF&width=1800`;
console.log('Descargando diagrama del MVP...');

const response = await fetch(url);
if (!response.ok) {
  console.error('mermaid.ink respondió', response.status);
  process.exit(1);
}

const buffer = Buffer.from(await response.arrayBuffer());
fs.writeFileSync(outPath, buffer);
console.log('OK:', outPath, `(${buffer.length} bytes)`);
