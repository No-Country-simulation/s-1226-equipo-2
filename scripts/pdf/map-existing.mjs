import fs from 'node:fs';

const [mdPath, pngDir, printMdPath] = process.argv.slice(2);
const md = fs.readFileSync(mdPath, 'utf8');
const re = /```mermaid\r?\n([\s\S]*?)```/g;
let count = 0;

const out = md.replace(re, () => {
  count += 1;
  const png = `${pngDir}/diagrama-${String(count).padStart(2, '0')}.png`;
  if (!fs.existsSync(png)) {
    console.error('Falta imagen:', png);
    process.exit(1);
  }
  return `![](${png})`;
});

fs.writeFileSync(printMdPath, out);
console.log(`OK: ${count} diagramas reutilizados`);
