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
const VENTANA_INICIO = "2027-02-11T10:00:00.000Z";
const VENTANA_FIN = "2027-02-11T12:00:00.000Z";
const MOTIVO = "Cliente suspendió el servicio antes de firmar la conformidad.";

test("4.2 cancelación desde pendiente_conformidad con motivo", () => {
  const creacion = ots.createOtMock({
    cliente_id: CLIENTE,
    sede_id: SEDE,
    equipo_id: EQUIPO,
    tipo_servicio_id: TIPO,
    prioridad: "media",
    descripcion: "Prueba flujo 4.2",
    ventana_inicio: VENTANA_INICIO,
    ventana_fin: VENTANA_FIN,
  });
  assert.equal(creacion.ok, true, JSON.stringify(creacion));
  if (!creacion.ok) return;
  const otId = creacion.ot.id;

  const asignacion = ots.transicionarOtMock(otId, {
    evento: "asignar",
    estado_esperado: "pendiente",
    payload: { tecnico_id: TECNICO, ventana_inicio: VENTANA_INICIO, ventana_fin: VENTANA_FIN },
  });
  assert.equal(asignacion.ok, true, JSON.stringify(asignacion));

  const avance = ots.simularAvanceTecnicoMock(otId, "conforme");
  assert.equal(avance.ok, true, JSON.stringify(avance));
  if (!avance.ok) return;
  assert.equal(avance.ot.estado, "pendiente_conformidad");

  const sinMotivo = ots.transicionarOtMock(otId, {
    evento: "cancelar",
    estado_esperado: "pendiente_conformidad",
  });
  assert.equal(sinMotivo.ok, false);
  if (!sinMotivo.ok) {
    assert.equal(sinMotivo.status, 400);
    assert.equal(sinMotivo.error, "motivo_requerido");
  }
  assert.equal(ots.getOtDetalleMock(otId)?.estado, "pendiente_conformidad");

  const estadoObsoleto = ots.transicionarOtMock(otId, {
    evento: "cancelar",
    estado_esperado: "asignada",
    motivo: MOTIVO,
  });
  assert.equal(estadoObsoleto.ok, false);
  if (!estadoObsoleto.ok) {
    assert.equal(estadoObsoleto.status, 409);
    assert.equal(estadoObsoleto.error, "estado_conflicto");
    assert.equal(estadoObsoleto.estado_actual, "pendiente_conformidad");
  }

  const cancelacion = ots.transicionarOtMock(otId, {
    evento: "cancelar",
    estado_esperado: "pendiente_conformidad",
    motivo: MOTIVO,
  });
  assert.equal(cancelacion.ok, true, JSON.stringify(cancelacion));
  if (!cancelacion.ok) return;
  assert.equal(cancelacion.ot.estado, "cancelada");
  assert.equal(cancelacion.ot.asignacion, null);
  assert.equal(cancelacion.ot.tecnico_nombre, null);
  assert.equal(ots.getOtDetalleMock(otId)?.estado, "cancelada");
  assert.equal(ots.listOtsMock().find((o) => o.id === otId)?.estado, "cancelada");

  const ejecucion = ots.getEjecucionByOtMock(otId);
  assert.ok(ejecucion?.cerrada_en);

  const historial = ots.getHistorialOtMock(otId);
  const cancelados = historial.filter((h) => h.evento === "cancelar");
  assert.equal(cancelados.length, 1);
  assert.equal(cancelados[0].estado_anterior, "pendiente_conformidad");
  assert.equal(cancelados[0].estado_nuevo, "cancelada");
  assert.equal(cancelados[0].motivo, MOTIVO);

  const repetida = ots.transicionarOtMock(otId, {
    evento: "cancelar",
    estado_esperado: "pendiente_conformidad",
    motivo: MOTIVO,
  });
  assert.equal(repetida.ok, false);
  if (!repetida.ok) {
    assert.equal(repetida.status, 409);
    assert.equal(repetida.error, "estado_conflicto");
    assert.equal(repetida.estado_actual, "cancelada");
  }
});
