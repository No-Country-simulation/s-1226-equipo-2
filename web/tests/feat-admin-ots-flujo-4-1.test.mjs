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

const ots = await import(pathToFileURL(path.join(root, "lib/api/ots.ts")).href);

const CLIENTE = "00000000-0000-0000-0000-000000000101";
const SEDE = "00000000-0000-0000-0000-000000000201";
const EQUIPO = "00000000-0000-0000-0000-000000000301";
const TIPO = "00000000-0000-0000-0000-000000000401";
const TECNICO = "00000000-0000-0000-0000-000000000502";
const VENTANA_INICIO = "2027-02-10T10:00:00.000Z";
const VENTANA_FIN = "2027-02-10T12:00:00.000Z";

function crearOtBase() {
  return ots.createOtMock({
    cliente_id: CLIENTE,
    sede_id: SEDE,
    equipo_id: EQUIPO,
    tipo_servicio_id: TIPO,
    prioridad: "media",
    descripcion: "Prueba flujo 4.1",
    ventana_inicio: VENTANA_INICIO,
    ventana_fin: VENTANA_FIN,
  });
}

test("4.1 creación → asignación → avance técnico simulado → cierre admin", () => {
  const creacion = crearOtBase();
  assert.equal(creacion.ok, true, JSON.stringify(creacion));
  if (!creacion.ok) return;
  const otId = creacion.ot.id;
  assert.equal(creacion.ot.estado, "pendiente");
  assert.equal(ots.getOtDetalleMock(otId)?.estado, "pendiente");
  assert.ok(ots.listOtsMock().some((o) => o.id === otId));

  const asignacion = ots.transicionarOtMock(otId, {
    evento: "asignar",
    estado_esperado: "pendiente",
    payload: { tecnico_id: TECNICO, ventana_inicio: VENTANA_INICIO, ventana_fin: VENTANA_FIN },
  });
  assert.equal(asignacion.ok, true, JSON.stringify(asignacion));
  if (!asignacion.ok) return;
  assert.equal(asignacion.ot.estado, "asignada");
  assert.equal(asignacion.ot.asignacion?.tecnico_id, TECNICO);

  const conflicto = ots.transicionarOtMock(otId, {
    evento: "finalizar",
    estado_esperado: "pendiente",
  });
  assert.equal(conflicto.ok, false);
  if (!conflicto.ok) {
    assert.equal(conflicto.status, 409);
    assert.equal(conflicto.error, "estado_conflicto");
    assert.equal(conflicto.estado_actual, "asignada");
  }

  const bloqueoCampo = ots.transicionarOtMock(otId, {
    evento: "completar_trabajo",
    estado_esperado: "asignada",
  });
  assert.equal(bloqueoCampo.ok, false);
  if (!bloqueoCampo.ok) {
    assert.equal(bloqueoCampo.status, 403);
    assert.equal(bloqueoCampo.error, "no_autorizado");
  }

  const avance = ots.simularAvanceTecnicoMock(otId, "conforme");
  assert.equal(avance.ok, true, JSON.stringify(avance));
  if (!avance.ok) return;
  assert.equal(avance.ot.estado, "pendiente_conformidad");

  const ejecucionAntes = ots.getEjecucionByOtMock(otId);
  assert.ok(ejecucionAntes);
  assert.equal(ejecucionAntes.id, avance.ejecucion_id);
  assert.equal(ejecucionAntes.conformidad?.resultado, "conforme");
  assert.equal(ejecucionAntes.checklist.length > 0, true);
  assert.equal(ejecucionAntes.checklist.every((i) => i.completado), true);
  assert.equal(ejecucionAntes.evidencias.length > 0, true);

  const cierre = ots.transicionarOtMock(otId, {
    evento: "finalizar",
    estado_esperado: "pendiente_conformidad",
  });
  assert.equal(cierre.ok, true, JSON.stringify(cierre));
  if (!cierre.ok) return;
  assert.equal(cierre.ot.estado, "finalizada");
  assert.equal(ots.getOtDetalleMock(otId)?.estado, "finalizada");

  const ejecucionDespues = ots.getEjecucionByOtMock(otId);
  assert.ok(ejecucionDespues?.cerrada_en);

  const eventos = ots.getHistorialOtMock(otId).map((h) => h.evento);
  for (const esperado of ["asignar", "iniciar_viaje", "iniciar_trabajo", "completar_trabajo", "finalizar"]) {
    assert.ok(eventos.includes(esperado), `Falta evento '${esperado}' en historial: ${eventos.join(", ")}`);
  }
});
