import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

/*
 * Genera el PDF con Chrome (CDP) usando el mismo template de pie de página
 * que los PDFs originales del 9-dic-2026.
 *
 * Uso: node pdf-cdp.mjs <doc.html> <salida.pdf> "<texto del pie>"
 * Requiere: CHROME_PATH (o Chrome/Chromium en el PATH o en la caché de Puppeteer).
 */

const [, , htmlPath, outPath, footerLabel = 'FieldFlow'] = process.argv;

if (!htmlPath || !outPath) {
  console.error('Uso: node pdf-cdp.mjs <doc.html> <salida.pdf> "<texto del pie>"');
  process.exit(1);
}

function findChrome() {
  const fromEnv = process.env.CHROME_PATH;
  if (fromEnv) {
    if (!fs.existsSync(fromEnv)) {
      throw new Error(`CHROME_PATH no existe: ${fromEnv}`);
    }
    return fromEnv;
  }

  const candidates = [
    '/usr/bin/google-chrome-stable',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }

  const cacheDir = path.join(os.homedir(), '.cache', 'puppeteer', 'chrome');
  if (fs.existsSync(cacheDir)) {
    const builds = fs
      .readdirSync(cacheDir)
      .filter((name) => fs.statSync(path.join(cacheDir, name)).isDirectory())
      .sort()
      .reverse();
    for (const build of builds) {
      const candidate = path.join(cacheDir, build, 'chrome-linux64', 'chrome');
      if (fs.existsSync(candidate)) return candidate;
    }
  }

  throw new Error(
    'No se encontró Chrome. Definí CHROME_PATH=/ruta/al/chrome o instalá google-chrome/chromium.'
  );
}

const chrome = findChrome();
const port = Number(process.env.PDF_CDP_PORT || 9333);
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'ff-pdf-'));
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const chromeProc = spawn(
  chrome,
  [
    '--headless',
    '--no-sandbox',
    '--disable-gpu',
    '--disable-dev-shm-usage',
    '--remote-allow-origins=*',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`,
    '--no-first-run',
    '--no-default-browser-check',
    'about:blank',
  ],
  { stdio: ['ignore', 'ignore', 'ignore'] }
);

function cleanup() {
  try {
    chromeProc.kill('SIGTERM');
  } catch {
    /* chrome ya terminó */
  }
  try {
    fs.rmSync(profile, { recursive: true, force: true });
  } catch {
    /* perfil en uso; se limpia en el próximo arranque */
  }
}

async function wsUrl() {
  for (let i = 0; i < 150; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (res.ok) {
        const json = await res.json();
        return json.webSocketDebuggerUrl;
      }
    } catch {
      /* chrome todavía arrancando */
    }
    await sleep(200);
  }
  throw new Error('Chrome no expuso el endpoint de DevTools');
}

try {
  const url = await wsUrl();
  const ws = new WebSocket(url);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });

  let nextId = 0;
  const pending = new Map();
  ws.addEventListener('message', (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(JSON.stringify(msg.error)));
      else resolve(msg.result);
    }
  });

  function send(method, params = {}, sessionId) {
    return new Promise((resolve, reject) => {
      const id = ++nextId;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
    });
  }

  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });

  await send('Page.enable', {}, sessionId);
  await send('Emulation.setEmulatedMedia', { media: 'print' }, sessionId);
  const urlFile = htmlPath.startsWith('file://') ? htmlPath : `file://${htmlPath}`;
  await send('Page.navigate', { url: urlFile }, sessionId);
  await sleep(Number(process.env.PDF_WAIT_MS || 2500));

  // Mismo pie que los PDFs originales (Chrome lo renderiza en el margen inferior).
  const footer = `<div style="width:100%; font-family:'DejaVu Sans',sans-serif; font-size:8px; color:#5b6b73; padding:0 15mm; display:flex; justify-content:space-between;">
  <span>${footerLabel}</span>
  <span>Página <span class="pageNumber"></span> de <span class="totalPages"></span></span>
</div>`;

  const result = await send(
    'Page.printToPDF',
    {
      paperWidth: 8.27,
      paperHeight: 11.69,
      marginTop: 0.63,
      marginBottom: 0.71,
      marginLeft: 0.59,
      marginRight: 0.59,
      printBackground: true,
      displayHeaderFooter: true,
      headerTemplate: '<div></div>',
      footerTemplate: footer,
      preferCSSPageSize: false,
    },
    sessionId
  );

  fs.writeFileSync(outPath, Buffer.from(result.data, 'base64'));
  console.log('PDF generado:', outPath);

  ws.close();
  cleanup();
  process.exit(0);
} catch (error) {
  cleanup();
  console.error('Error generando el PDF:', error.message);
  process.exit(1);
}
