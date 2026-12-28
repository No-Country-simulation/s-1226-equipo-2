import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  ApiConflictError,
  postTransicionOt,
} from "../lib/api/ots-tecnico-client.ts";
import { isOtEstado } from "../lib/api/openapi-types.ts";
import {
  obtenerOtMock,
  transicionarOtMock,
} from "../lib/api/ots-tecnico-mock.ts";

const CARLOS = {
  id: "00000000-0000-0000-0000-000000000502",
  nombre: "Carlos Méndez",
  rol: "tecnico",
  telefono: "+57 300 000 0002",
};
const OT_CARLOS = "00000000-0000-0000-0000-000000000601";

function stubFetch(body, status = 409) {
  const calls = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (input, init = {}) => {
    calls.push({ input, init });
    return new Response(JSON.stringify(body), {
      status,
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

function instalarDispatcher(perfil) {
  const original = globalThis.fetch;
  globalThis.fetch = async (input, init = {}) => {
    const url = new URL(String(input), "http://local.invalid");
    const path = url.pathname;
    const method = (init.method ?? "GET").toUpperCase();
    let resultado;
    if (method === "GET" && /^\/api\/v1\/ots\/[^/]+$/.test(path)) {
      resultado = obtenerOtMock(decodeURIComponent(path.split("/")[4]), perfil);
    } else if (method === "POST" && /^\/api\/v1\/ots\/[^/]+\/transiciones$/.test(path)) {
      resultado = transicionarOtMock(
        decodeURIComponent(path.split("/")[4]),
        perfil,
        new Headers(init.headers).get("Idempotency-Key"),
        init.body ? JSON.parse(String(init.body)) : null
      );
    } else {
      resultado = {
        ok: false,
        status: 404,
        body: { codigo: "no_encontrado", mensaje: "Ruta no encontrada." },
      };
    }
    return new Response(JSON.stringify(resultado.ok ? resultado.data : resultado.body), {
      status: resultado.status,
      headers: { "content-type": "application/json" },
    });
  };
  return () => {
    globalThis.fetch = original;
  };
}

test("4.2 409 estado_conflicto simulado: ApiConflictError con estadoActual y mensaje del contrato", async () => {
  const body = {
    codigo: "estado_conflicto",
    error: "estado_conflicto",
    mensaje: "estado_esperado=asignada no coincide con estado actual=en_camino",
    estado_actual: "en_camino",
  };
  const stub = stubFetch(body, 409);
  try {
    await assert.rejects(
      () =>
        postTransicionOt(
          OT_CARLOS,
          { evento: "iniciar_trabajo", estado_esperado: "asignada" },
          { idempotencyKey: "t42-sim-conflicto-0001" }
        ),
      (error) => {
        assert.ok(error instanceof ApiConflictError);
        assert.ok(error instanceof Error);
        assert.equal(error.status, 409);
        assert.equal(error.codigo, "estado_conflicto");
        assert.equal(error.message, body.mensaje);
        assert.equal(error.estadoActual, "en_camino");
        assert.equal(isOtEstado(error.estadoActual), true);
        assert.deepEqual(error.body, body);
        return true;
      }
    );
    assert.equal(stub.calls.length, 1);
    assert.equal(String(stub.calls[0].init.method), "POST");
    assert.equal(
      String(stub.calls[0].init.headers["Idempotency-Key"]),
      "t42-sim-conflicto-0001"
    );
    assert.deepEqual(JSON.parse(String(stub.calls[0].init.body)), {
      evento: "iniciar_trabajo",
      estado_esperado: "asignada",
    });
  } finally {
    stub.restore();
  }
});

test("4.2 409 idempotencia_conflicto simulado: mismo error sin estadoActual", async () => {
  const body = {
    codigo: "idempotencia_conflicto",
    error: "idempotencia_conflicto",
    mensaje: "Idempotency-Key ya usada con otro contenido.",
  };
  const stub = stubFetch(body, 409);
  try {
    await assert.rejects(
      () =>
        postTransicionOt(
          OT_CARLOS,
          { evento: "iniciar_viaje", estado_esperado: "asignada" },
          { idempotencyKey: "t42-sim-idempotencia" }
        ),
      (error) => {
        assert.ok(error instanceof ApiConflictError);
        assert.equal(error.status, 409);
        assert.equal(error.codigo, "idempotencia_conflicto");
        assert.equal(error.message, body.mensaje);
        assert.equal(error.estadoActual, undefined);
        return true;
      }
    );
  } finally {
    stub.restore();
  }
});

test("4.2 409 real vía mock: estado_esperado obsoleto no muta OT ni historial", async () => {
  const restore = instalarDispatcher(CARLOS);
  try {
    const inicial = await obtenerOtMock(OT_CARLOS, CARLOS);
    assert.equal(inicial.ok, true);
    assert.equal(inicial.data.estado, "asignada");
    const historialInicial = inicial.data.historial.length;

    const viaje = await postTransicionOt(
      OT_CARLOS,
      { evento: "iniciar_viaje", estado_esperado: "asignada" },
      { idempotencyKey: "t42-real-viaje-0001" }
    );
    assert.equal(viaje.estado, "en_camino");

    await assert.rejects(
      () =>
        postTransicionOt(
          OT_CARLOS,
          { evento: "iniciar_viaje", estado_esperado: "asignada" },
          { idempotencyKey: "t42-real-viaje-stale" }
        ),
      (error) => {
        assert.ok(error instanceof ApiConflictError);
        assert.equal(error.status, 409);
        assert.equal(error.codigo, "estado_conflicto");
        assert.equal(error.estadoActual, "en_camino");
        assert.match(error.message, /estado_esperado=asignada/);
        return true;
      }
    );

    await assert.rejects(
      () =>
        postTransicionOt(
          OT_CARLOS,
          { evento: "iniciar_trabajo", estado_esperado: "asignada" },
          { idempotencyKey: "t42-real-viaje-0001" }
        ),
      (error) => {
        assert.ok(error instanceof ApiConflictError);
        assert.equal(error.codigo, "idempotencia_conflicto");
        assert.equal(error.estadoActual, undefined);
        return true;
      }
    );

    const final = await obtenerOtMock(OT_CARLOS, CARLOS);
    assert.equal(final.ok, true);
    assert.equal(final.data.estado, "en_camino");
    assert.equal(final.data.historial.length, historialInicial + 1);
  } finally {
    restore();
  }
});

test("4.2 UX del 409: mensaje, estado actual y refresco en ot-detalle-screen", () => {
  const fuente = readFileSync(
    new URL(
      "../app/tecnico/ots/[id]/_components/ot-detalle-screen.tsx",
      import.meta.url
    ),
    "utf8"
  );
  assert.match(fuente, /instanceof ApiConflictError/);
  assert.match(fuente, /El estado cambió en el servidor/);
  assert.match(fuente, /estadoActual: e\.estadoActual/);
  assert.match(fuente, /Estado actual:/);
  assert.match(fuente, /No se aplicó el cambio/);
  assert.match(fuente, /Refrescar detalle/);
  assert.match(fuente, /function refrescarDetalle\(\)/);
});
