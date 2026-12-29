import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  esItemChecklistValido,
  evaluarPuertasCompletarTrabajo,
} from "../lib/ejecucion-puertas.ts";

function itemBooleano(id, resultado = "si", observacion = "") {
  return {
    id,
    etiqueta: `Ítem ${id}`,
    tipo: "booleano",
    resultado,
    observacion,
  };
}

test("3.1 puertas: exige checklist no vacío al 100%", () => {
  const vacio = evaluarPuertasCompletarTrabajo({
    checklist: [],
    notas: "Trabajo realizado",
    observaciones: "",
  });
  assert.equal(vacio.cumple, false);
  assert.equal(vacio.checklistTieneItems, false);
  assert.equal(vacio.checklistOk, false);
  assert.equal(vacio.fotosBloquean, false);
  assert.ok(vacio.motivosBloqueo.length > 0);

  const incompleto = evaluarPuertasCompletarTrabajo({
    checklist: [itemBooleano("1", "si"), itemBooleano("2", null)],
    notas: "Trabajo realizado",
  });
  assert.equal(incompleto.cumple, false);
  assert.equal(incompleto.checklistOk, false);
  assert.equal(incompleto.itemsCompletos, 1);
  assert.equal(incompleto.itemsPendientes, 1);
});

test("3.1 puertas: N/A solo cuenta si tiene justificación no vacía", () => {
  for (const obs of ["", "   ", null, undefined]) {
    const r = evaluarPuertasCompletarTrabajo({
      checklist: [itemBooleano("1", "si"), itemBooleano("2", "N/A", obs)],
      notas: "Nota de ejecución",
    });
    assert.equal(r.cumple, false, `debió bloquear obs=${JSON.stringify(obs)}`);
    assert.equal(r.checklistOk, false);
    assert.equal(r.naSinJustificar, 1);
    assert.ok(r.motivosBloqueo.some((m) => m.includes("N/A")));
  }

  const justificado = evaluarPuertasCompletarTrabajo({
    checklist: [
      itemBooleano("1", "no", "Falló pero se deja asentado"),
      itemBooleano("2", "n/a", "  No aplica por modelo de equipo  "),
    ],
    observaciones: "Se deja observación general del servicio.",
  });
  assert.equal(justificado.naSinJustificar, 0);
  assert.equal(justificado.checklistOk, true);
  assert.equal(justificado.cumple, true);
  assert.equal(justificado.tieneNotaUObservacion, true);
});

test("3.1 puertas: exige al menos 1 nota u observación no vacía (solo espacios no vale)", () => {
  const checklist = [itemBooleano("1", "si"), itemBooleano("2", "no")];
  for (const [notas, observaciones] of [
    ["", ""],
    [null, null],
    ["   ", "\n\t"],
    [undefined, undefined],
  ]) {
    const r = evaluarPuertasCompletarTrabajo({ checklist, notas, observaciones });
    assert.equal(r.checklistOk, true);
    assert.equal(r.tieneNotaUObservacion, false);
    assert.equal(r.cumple, false);
  }

  assert.equal(
    evaluarPuertasCompletarTrabajo({ checklist, notas: "Solo nota" }).cumple,
    true
  );
  assert.equal(
    evaluarPuertasCompletarTrabajo({ checklist, observaciones: "Solo obs" }).cumple,
    true
  );
});

test("3.1 puertas: numéricos requieren valor finito y fotos nunca bloquean", () => {
  assert.equal(
    esItemChecklistValido({ tipo: "numero", resultado: "0", valor: 0 }),
    true
  );
  assert.equal(
    esItemChecklistValido({ tipo: "numero", resultado: "abc", valor: null }),
    false
  );
  assert.equal(
    esItemChecklistValido({ tipo: "numero", resultado: "NaN", valor: NaN }),
    false
  );

  const completoSinFotos = evaluarPuertasCompletarTrabajo({
    checklist: [
      { tipo: "numero", resultado: "12.5", valor: 12.5 },
      itemBooleano("b1", "si"),
    ],
    notas: "Medición tomada sin fotos",
  });
  assert.equal(completoSinFotos.cumple, true);
  assert.equal(completoSinFotos.fotosBloquean, false);
});

test("3.2 cableado: ot-detalle-screen conserva transición API, manejo 409/refresco de historial y aplica puertas", () => {
  const screen = readFileSync(
    new URL(
      "../app/tecnico/ots/[id]/_components/ot-detalle-screen.tsx",
      import.meta.url
    ),
    "utf8"
  );
  assert.match(screen, /postTransicionOt\(/);
  assert.match(screen, /estado_esperado: detalle\.estado/);
  assert.match(screen, /instanceof ApiConflictError/);
  assert.match(screen, /estadoActual: e\.estadoActual/);
  assert.match(screen, /function refrescarDetalle\(\)/);
  assert.match(screen, /setHistorialIntentos\(\(n\) => n \+ 1\)/);
  assert.match(screen, /evento === "completar_trabajo" && !puertasCompletarOk/);
  assert.match(screen, /onCompletarTrabajo=\{solicitarCompletarTrabajo\}/);
  assert.match(screen, /onPuertasChange=\{setPuertasCompletarCumplidas\}/);

  const panel = readFileSync(
    new URL(
      "../app/tecnico/ots/[id]/_components/ejecucion-panel.tsx",
      import.meta.url
    ),
    "utf8"
  );
  assert.match(panel, /evaluarPuertasCompletarTrabajo\(/);
  assert.match(panel, /disabled=\{!puedeCompletar\}/);
});
