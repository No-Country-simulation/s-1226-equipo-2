import test from "node:test";
import assert from "node:assert/strict";
import {
  ApiConflictError,
  ApiHttpError,
  fetchMisOts,
  fetchOtDetalle,
  postTransicionOt,
} from "../lib/api/ots-tecnico-client.ts";
import { TRANSICIONES_CAMPO_REGLA } from "../lib/api/openapi-types.ts";
import {
  historialEquipoMock,
  listarMisOtsMock,
  obtenerOtMock,
  transicionarOtMock,
} from "../lib/api/ots-tecnico-mock.ts";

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
const OT_CARLOS = "00000000-0000-0000-0000-000000000601";
const OT_ANDREA = "00000000-0000-0000-0000-000000000602";

function instalarDispatcher(perfil) {
  const calls = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (input, init = {}) => {
    const url = new URL(String(input), "http://local.invalid");
    const path = url.pathname;
    const method = (init.method ?? "GET").toUpperCase();
    let resultado;

    if (method === "GET" && path === "/api/v1/me/ots") {
      resultado = listarMisOtsMock(perfil.id, Object.fromEntries(url.searchParams));
    } else if (method === "GET" && /^\/api\/v1\/ots\/[^/]+$/.test(path)) {
      resultado = obtenerOtMock(decodeURIComponent(path.split("/")[4]), perfil);
    } else if (method === "POST" && /^\/api\/v1\/ots\/[^/]+\/transiciones$/.test(path)) {
      const id = decodeURIComponent(path.split("/")[4]);
      const body = init.body ? JSON.parse(String(init.body)) : null;
      resultado = transicionarOtMock(
        id,
        perfil,
        new Headers(init.headers).get("Idempotency-Key"),
        body
      );
    } else if (method === "GET" && /^\/api\/v1\/equipos\/[^/]+\/historial$/.test(path)) {
      resultado = historialEquipoMock(
        decodeURIComponent(path.split("/")[4]),
        Object.fromEntries(url.searchParams)
      );
    } else {
      resultado = {
        ok: false,
        status: 404,
        body: { codigo: "no_encontrado", mensaje: "Ruta no encontrada." },
      };
    }

    calls.push({ method, path, init });
    return new Response(JSON.stringify(resultado.ok ? resultado.data : resultado.body), {
      status: resultado.status,
      headers: { "content-type": "application/json" },
    });
  };
  return {
    calls,
    restore: () => {
      globalThis.fetch = original;
    },
  };
}

test("4.1 flujo asignada → en_camino → en_ejecucion (hasta punto permitido)", async () => {
  const dispatcher = instalarDispatcher(CARLOS);
  try {
    const listado = await fetchMisOts({ estado: "asignada" });
    const resumen = listado.items.find((ot) => ot.id === OT_CARLOS);
    assert.ok(resumen, "OT-2026-0001 debe aparecer en Mis OTs del dueño");
    assert.equal(resumen.estado, "asignada");

    const inicial = await fetchOtDetalle(OT_CARLOS);
    assert.equal(inicial.codigo, "OT-2026-0001");
    assert.equal(inicial.estado, "asignada");
    assert.equal(
      inicial.asignaciones.some(
        (a) => a.es_dueno && a.tecnico.id === CARLOS.id
      ),
      true
    );

    assert.equal(TRANSICIONES_CAMPO_REGLA.iniciar_viaje.desde, "asignada");
    assert.equal(TRANSICIONES_CAMPO_REGLA.iniciar_viaje.hacia, "en_camino");
    const enCamino = await postTransicionOt(
      OT_CARLOS,
      { evento: "iniciar_viaje", estado_esperado: inicial.estado },
      { idempotencyKey: "t41-viaje-carlos-0001" }
    );
    assert.equal(enCamino.estado, "en_camino");
    const viaje = enCamino.historial[enCamino.historial.length - 1];
    assert.equal(viaje.estado_anterior, "asignada");
    assert.equal(viaje.estado_nuevo, "en_camino");
    assert.equal(viaje.evento, "iniciar_viaje");
    assert.equal(viaje.actor?.id, CARLOS.id);
    assert.match(viaje.ocurrido_en, /^\d{4}-\d{2}-\d{2}T.*Z$/);

    const persistidoEnCamino = await fetchOtDetalle(OT_CARLOS);
    assert.equal(persistidoEnCamino.estado, "en_camino");

    assert.equal(TRANSICIONES_CAMPO_REGLA.iniciar_trabajo.desde, "en_camino");
    assert.equal(TRANSICIONES_CAMPO_REGLA.iniciar_trabajo.hacia, "en_ejecucion");
    const enEjecucion = await postTransicionOt(
      OT_CARLOS,
      { evento: "iniciar_trabajo", estado_esperado: persistidoEnCamino.estado },
      { idempotencyKey: "t41-trabajo-carlos-0001" }
    );
    assert.equal(enEjecucion.estado, "en_ejecucion");
    const trabajo = enEjecucion.historial[enEjecucion.historial.length - 1];
    assert.equal(trabajo.estado_anterior, "en_camino");
    assert.equal(trabajo.estado_nuevo, "en_ejecucion");
    assert.equal(trabajo.evento, "iniciar_trabajo");
    assert.ok(enEjecucion.ultima_ejecucion, "debe crearse una ejecución");
    assert.equal(enEjecucion.ultima_ejecucion.cerrada_en, null);
    assert.match(enEjecucion.ultima_ejecucion.iniciada_en, /^\d{4}-\d{2}-\d{2}T.*Z$/);
    assert.ok(enEjecucion.ultima_ejecucion.checklist.length > 0);
    assert.equal(
      enEjecucion.ultima_ejecucion.checklist.every((item) => item.completado === false),
      true
    );

    const persistidoEnEjecucion = await fetchOtDetalle(OT_CARLOS);
    assert.equal(persistidoEnEjecucion.estado, "en_ejecucion");
    assert.equal(
      persistidoEnEjecucion.ultima_ejecucion?.id,
      enEjecucion.ultima_ejecucion.id
    );

    const replay = await postTransicionOt(
      OT_CARLOS,
      { evento: "iniciar_trabajo", estado_esperado: "en_camino" },
      { idempotencyKey: "t41-trabajo-carlos-0001" }
    );
    assert.equal(replay.estado, "en_ejecucion");
    assert.equal(replay.ultima_ejecucion.id, enEjecucion.ultima_ejecucion.id);
    assert.equal(replay.historial.length, enEjecucion.historial.length);

    const posts = dispatcher.calls.filter((c) => c.method === "POST");
    assert.equal(posts.length, 3, "dos transiciones + un replay idempotente");
    for (const post of posts) {
      const body = JSON.parse(String(post.init.body));
      assert.equal(typeof body.estado_esperado, "string");
      assert.ok(body.estado_esperado.length > 0);
      assert.match(String(post.init.headers["Idempotency-Key"]), /^.{8,128}$/);
    }
    assert.deepEqual(
      posts.slice(0, 2).map((p) => JSON.parse(String(p.init.body)).evento),
      ["iniciar_viaje", "iniciar_trabajo"]
    );
  } finally {
    dispatcher.restore();
  }
});

test("4.1 conflicto 409 y rechazo de evento de gestión al final del flujo", async () => {
  const dispatcher = instalarDispatcher(ANDREA);
  try {
    const inicial = await fetchOtDetalle(OT_ANDREA);
    assert.equal(inicial.estado, "en_ejecucion");

    await assert.rejects(
      () =>
        postTransicionOt(
          OT_ANDREA,
          { evento: "iniciar_viaje", estado_esperado: "asignada" },
          { idempotencyKey: "t41-viaje-andrea-stale" }
        ),
      (error) => {
        assert.ok(error instanceof ApiConflictError);
        assert.equal(error.status, 409);
        assert.equal(error.codigo, "estado_conflicto");
        assert.equal(error.estadoActual, "en_ejecucion");
        return true;
      }
    );

    await assert.rejects(
      () =>
        postTransicionOt(
          OT_ANDREA,
          { evento: "finalizar", estado_esperado: "en_ejecucion" },
          { idempotencyKey: "t41-admin-andrea-0001" }
        ),
      (error) => {
        assert.ok(error instanceof ApiHttpError);
        assert.equal(error.status, 403);
        assert.equal(error.codigo, "no_autorizado");
        return true;
      }
    );

    const despues = await fetchOtDetalle(OT_ANDREA);
    assert.equal(despues.estado, "en_ejecucion");
    assert.equal(despues.historial.length, inicial.historial.length);
  } finally {
    dispatcher.restore();
  }
});
