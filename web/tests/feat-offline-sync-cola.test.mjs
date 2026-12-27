import { registerHooks } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import test from "node:test";
import assert from "node:assert/strict";

const root = process.cwd();

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "server-only") {
      return { url: "data:text/javascript,export default {}", shortCircuit: true };
    }
    if (specifier.startsWith("@/")) {
      const base = path.join(root, specifier.slice(2));
      const file = path.extname(base) ? base : `${base}.ts`;
      return { url: pathToFileURL(file).href, shortCircuit: true };
    }
    if ((specifier.startsWith("./") || specifier.startsWith("../")) && context.parentURL) {
      const parent = fileURLToPath(context.parentURL);
      const candidate = path.resolve(path.dirname(parent), specifier);
      if (!path.extname(candidate) && fs.existsSync(`${candidate}.ts`)) {
        return { url: pathToFileURL(`${candidate}.ts`).href, shortCircuit: true };
      }
    }
    return nextResolve(specifier, context);
  },
});

const sync = await import(pathToFileURL(path.join(root, "lib/api/sync.ts")).href);
const ui = await import(pathToFileURL(path.join(root, "lib/sync-ui.ts")).href);

const CARLOS = {
  id: "00000000-0000-0000-0000-000000000502",
  nombre: "Carlos Méndez",
  rol: "tecnico",
  telefono: "+57 300 000 0002",
};
const ANDREA = {
  id: "00000000-0000-0000-0000-000000000503",
  nombre: "Andrea Ríos",
  rol: "tecnico",
  telefono: "+57 300 000 0003",
};

test("4.1 la cola simulada muestra estados y pendientes/errores por técnico", () => {
  const lista = sync.listarCambiosSyncMock(CARLOS);
  const estados = new Set(lista.items.map((c) => c.estado));
  assert.ok(estados.has("pendiente"));
  assert.ok(estados.has("error"));
  assert.ok(estados.has("guardado_local"));
  assert.equal(lista.items.some((c) => c.ot_codigo === "OT-2026-0002"), false);
  assert.equal(lista.resumen.errores, 2);
  assert.equal(lista.resumen.pendientes, 2);
  assert.ok(lista.resumen.criticos_pendientes >= 3);
  assert.equal(lista.resumen.estado_agregado, "error");
  assert.ok(ui.hayPendientesCriticos(lista.items));

  const otra = sync.listarCambiosSyncMock(ANDREA);
  assert.equal(otra.items.length, 1);
  assert.equal(otra.items[0].ot_codigo, "OT-2026-0002");
});

test("4.2 reintento manual cambia el estado a sincronizado y respeta ámbito", () => {
  const ajeno = sync.reintentarCambioSyncMock("cambio-transicion-601", ANDREA);
  assert.equal(ajeno.ok, false);
  if (!ajeno.ok) assert.equal(ajeno.status, 404);

  const res = sync.reintentarCambioSyncMock("cambio-transicion-601", CARLOS);
  assert.equal(res.ok, true);
  if (res.ok) assert.equal(res.estado, "sincronizado");

  const evidencia = sync.reintentarCambioSyncMock("cambio-evidencia-601", CARLOS);
  assert.equal(evidencia.ok, true);
  if (evidencia.ok) assert.equal(evidencia.estado, "sincronizado");

  const lista = sync.listarCambiosSyncMock(CARLOS);
  assert.equal(lista.items.find((c) => c.id === "cambio-transicion-601")?.estado, "sincronizado");
  assert.equal(lista.items.find((c) => c.id === "cambio-evidencia-601")?.estado, "sincronizado");
});

test("4.3 conflicto 409 no aplica el cambio, refresca estado remoto y conserva payload local", () => {
  const conflicto = sync.reintentarCambioSyncMock(sync.CAMBIO_CONFLICTO_ID, CARLOS);
  assert.equal(conflicto.ok, false);
  if (conflicto.ok) return;
  assert.equal(conflicto.status, 409);
  assert.equal(conflicto.error, "estado_conflicto");
  assert.equal(conflicto.estado_actual, "en_camino");
  assert.ok(conflicto.message.includes("estado_esperado=asignada"));

  const antes = sync.listarCambiosSyncMock(CARLOS).items.find((c) => c.id === sync.CAMBIO_CONFLICTO_ID);
  assert.equal(antes?.estado, "error");
  assert.equal(antes?.conflicto?.estado_actual, "en_camino");
  assert.equal(antes?.payload_local?.notas, "Intervención completada; tablero revisado y probado.");
  assert.equal(antes?.revisado, false);

  const refrescado = sync.refrescarConflictoSyncMock(sync.CAMBIO_CONFLICTO_ID, CARLOS);
  assert.ok(refrescado);
  assert.equal(refrescado?.revisado, true);
  assert.equal(refrescado?.conflicto?.estado_actual, "en_camino");
  assert.equal(refrescado?.payload_local?.notas, "Intervención completada; tablero revisado y probado.");

  const reintento = sync.reintentarCambioSyncMock(sync.CAMBIO_CONFLICTO_ID, CARLOS);
  assert.equal(reintento.ok, true);
  if (reintento.ok) assert.equal(reintento.estado, "sincronizado");

  const rearmado = sync.simularConflicto409Mock(CARLOS);
  assert.equal(rearmado?.estado, "error");
  assert.equal(rearmado?.revisado, false);
  assert.equal(rearmado?.conflicto?.error, "estado_conflicto");
});

test("4.4 la advertencia considera solo operaciones críticas pendientes", () => {
  const soloNoCritico = sync.listarCambiosSyncMock(CARLOS).items.map((c) => ({ ...c, critico: false }));
  assert.equal(ui.hayPendientesCriticos(soloNoCritico), false);
  const conCritico = soloNoCritico.map((c) => (c.id === sync.CAMBIO_CONFLICTO_ID ? { ...c, critico: true } : c));
  assert.equal(ui.hayPendientesCriticos(conCritico), true);
});
