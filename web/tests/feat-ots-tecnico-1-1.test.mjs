import test from "node:test";
import assert from "node:assert/strict";
import {
  API_V1_BASE,
  ApiConflictError,
  ApiHttpError,
  fetchHistorialEquipo,
  fetchMisOts,
  fetchOtDetalle,
  postTransicionOt,
} from "../lib/api/ots-tecnico-client.ts";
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
const ADMIN = {
  id: "00000000-0000-0000-0000-000000000501",
  nombre: "Diana Admin",
  rol: "admin",
  telefono: "+57 300 000 0001",
};
const OT_CARLOS = "00000000-0000-0000-0000-000000000601";
const OT_ANDREA = "00000000-0000-0000-0000-000000000602";
const EQUIPO_301 = "00000000-0000-0000-0000-000000000301";

function stubFetch(responseBody, status = 200) {
  const calls = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (input, init = {}) => {
    calls.push({ input, init });
    return new Response(JSON.stringify(responseBody), {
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

test("fetcher: consulta /me/ots con filtros de contrato", async () => {
  const page = { items: [], page: 1, page_size: 20, total: 0 };
  const stub = stubFetch(page);
  try {
    const result = await fetchMisOts({
      desde: "2026-12-26",
      hasta: "2026-12-26",
      estado: "asignada",
      page: 2,
      page_size: 10,
    });
    assert.deepEqual(result, page);
    assert.equal(stub.calls.length, 1);
    const url = new URL(stub.calls[0].input, "http://local.invalid");
    assert.equal(url.pathname, `${API_V1_BASE}/me/ots`);
    assert.equal(url.searchParams.get("desde"), "2026-12-26");
    assert.equal(url.searchParams.get("hasta"), "2026-12-26");
    assert.equal(url.searchParams.get("estado"), "asignada");
    assert.equal(url.searchParams.get("page"), "2");
    assert.equal(url.searchParams.get("page_size"), "10");
  } finally {
    stub.restore();
  }
});

test("fetcher: consulta /ots/{id} y /equipos/{id}/historial", async () => {
  const stub = stubFetch({ ok: true });
  try {
    await fetchOtDetalle(OT_CARLOS);
    await fetchHistorialEquipo(EQUIPO_301, { page: 2, page_size: 5 });
    assert.equal(stub.calls.length, 2);
    assert.equal(
      new URL(stub.calls[0].input, "http://local.invalid").pathname,
      `${API_V1_BASE}/ots/${OT_CARLOS}`
    );
    const hist = new URL(stub.calls[1].input, "http://local.invalid");
    assert.equal(hist.pathname, `${API_V1_BASE}/equipos/${EQUIPO_301}/historial`);
    assert.equal(hist.searchParams.get("page"), "2");
    assert.equal(hist.searchParams.get("page_size"), "5");
  } finally {
    stub.restore();
  }
});

test("fetcher: envía Idempotency-Key, estado_esperado y parsea 409", async () => {
  const stub = stubFetch(
    {
      codigo: "estado_conflicto",
      mensaje: "estado_esperado=asignada no coincide con estado actual=en_camino",
      estado_actual: "en_camino",
    },
    409
  );
  try {
    await assert.rejects(
      () =>
        postTransicionOt(
          OT_CARLOS,
          { evento: "iniciar_viaje", estado_esperado: "asignada" },
          { idempotencyKey: "clave-idempotente-0001" }
        ),
      (error) => {
        assert.ok(error instanceof ApiConflictError);
        assert.equal(error.status, 409);
        assert.equal(error.codigo, "estado_conflicto");
        assert.equal(error.estadoActual, "en_camino");
        assert.match(error.message, /no coincide/);
        return true;
      }
    );
    const { input, init } = stub.calls[0];
    assert.equal(input, `${API_V1_BASE}/ots/${OT_CARLOS}/transiciones`);
    assert.equal(init.method, "POST");
    assert.equal(init.headers["Idempotency-Key"], "clave-idempotente-0001");
    assert.deepEqual(JSON.parse(init.body), {
      evento: "iniciar_viaje",
      estado_esperado: "asignada",
    });
  } finally {
    stub.restore();
  }
});

test("fetcher: expone ApiHttpError en 401 y valida argumentos", async () => {
  const stub = stubFetch({ codigo: "unauthorized", mensaje: "Sin sesión" }, 401);
  try {
    await assert.rejects(() => fetchMisOts(), (error) => {
      assert.ok(error instanceof ApiHttpError);
      assert.equal(error.status, 401);
      assert.equal(error.codigo, "unauthorized");
      return true;
    });
    await assert.rejects(() => fetchOtDetalle(""), TypeError);
    await assert.rejects(
      () =>
        postTransicionOt(
          OT_CARLOS,
          { evento: "iniciar_viaje", estado_esperado: "asignada" },
          { idempotencyKey: "corta" }
        ),
      TypeError
    );
  } finally {
    stub.restore();
  }
});

test("mock /me/ots: solo OTs del técnico dueño y filtros", () => {
  const hoy = new Date().toISOString().slice(0, 10);
  const listado = listarMisOtsMock(CARLOS.id, {});
  assert.equal(listado.ok, true);
  if (!listado.ok) return;
  assert.equal(listado.data.total, 2);
  assert.deepEqual(
    listado.data.items.map((o) => o.codigo),
    ["OT-2026-0009", "OT-2026-0001"]
  );
  for (const item of listado.data.items) {
    assert.equal(item.cliente.nombre, "Hotel Aurora");
    assert.equal(item.sede.direccion, "Calle 93 #15-20");
    assert.equal(item.equipo.nombre, "Ascensor principal");
    assert.equal(item.tipo_servicio.codigo, "CORRECTIVO");
    assert.match(item.ventana_inicio, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/);
    assert.ok(["baja", "media", "alta", "critica"].includes(item.prioridad));
  }

  const porEstado = listarMisOtsMock(CARLOS.id, { estado: "asignada" });
  assert.equal(porEstado.ok, true);
  if (porEstado.ok) {
    assert.equal(porEstado.data.total, 1);
    assert.equal(porEstado.data.items[0].codigo, "OT-2026-0001");
  }

  const porFecha = listarMisOtsMock(CARLOS.id, { desde: hoy, hasta: hoy });
  assert.equal(porFecha.ok, true);
  if (porFecha.ok) assert.equal(porFecha.data.total, 1);

  const paginado = listarMisOtsMock(CARLOS.id, { page: "2", page_size: "1" });
  assert.equal(paginado.ok, true);
  if (paginado.ok) {
    assert.equal(paginado.data.total, 2);
    assert.equal(paginado.data.items.length, 1);
    assert.equal(paginado.data.items[0].codigo, "OT-2026-0001");
  }

  assert.equal(listarMisOtsMock(CARLOS.id, { estado: "invalido" }).ok, false);
  assert.equal(listarMisOtsMock(CARLOS.id, { desde: "26-12-2026" }).ok, false);
});

test("mock /ots/{id}: detalle completo y control de acceso", () => {
  const autorizado = obtenerOtMock(OT_CARLOS, CARLOS);
  assert.equal(autorizado.ok, true);
  if (autorizado.ok) {
    assert.equal(autorizado.data.codigo, "OT-2026-0001");
    assert.equal(autorizado.data.estado, "asignada");
    assert.ok(autorizado.data.descripcion);
    assert.equal(autorizado.data.asignaciones.length, 1);
    assert.equal(autorizado.data.asignaciones[0].es_dueno, true);
    assert.equal(autorizado.data.plantilla_checklist?.length, 5);
    assert.ok(autorizado.data.historial.length > 0);
    assert.equal(autorizado.data.ultima_ejecucion, null);
  }

  const ajena = obtenerOtMock(OT_CARLOS, ANDREA);
  assert.equal(ajena.ok, false);
  if (!ajena.ok) {
    assert.equal(ajena.status, 403);
    assert.equal(ajena.body.codigo, "prohibido");
  }

  const inexistente = obtenerOtMock("00000000-0000-0000-0000-999999999999", CARLOS);
  assert.equal(inexistente.ok, false);
  if (!inexistente.ok) assert.equal(inexistente.status, 404);
});

test("mock /equipos/{id}/historial: orden cronológico descendente y paginación", () => {
  const res = historialEquipoMock(EQUIPO_301, {});
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.ok(res.data.total >= 2);
    for (const item of res.data.items) {
      assert.ok([OT_CARLOS, "00000000-0000-0000-0000-000000000603"].includes(item.ot_id));
      assert.ok(["OT-2026-0001", "OT-2026-0009"].includes(item.codigo));
      assert.ok(item.estado);
      assert.ok(item.fecha);
      assert.ok(item.resumen);
    }
    for (let i = 1; i < res.data.items.length; i++) {
      assert.ok(res.data.items[i - 1].fecha >= res.data.items[i].fecha);
    }
  }

  const pagina = historialEquipoMock(EQUIPO_301, { page: 2, page_size: 1 });
  assert.equal(pagina.ok, true);
  if (pagina.ok) {
    assert.equal(pagina.data.items.length, 1);
    assert.equal(pagina.data.page, 2);
  }
  assert.equal(
    historialEquipoMock("00000000-0000-0000-0000-999999999999", {}).ok,
    false
  );
});

test("mock transiciones de campo: flujo, 409, idempotencia y rol", () => {
  const keyViaje = "test-ots-tecnico-viaje-0001";
  const viaje = transicionarOtMock(
    OT_CARLOS,
    CARLOS,
    keyViaje,
    { evento: "iniciar_viaje", estado_esperado: "asignada" }
  );
  assert.equal(viaje.ok, true);
  if (viaje.ok) {
    assert.equal(viaje.data.estado, "en_camino");
    assert.equal(viaje.data.historial.at(-1)?.evento, "iniciar_viaje");
    assert.equal(viaje.data.historial.at(-1)?.actor?.id, CARLOS.id);
  }

  const replay = transicionarOtMock(
    OT_CARLOS,
    CARLOS,
    keyViaje,
    { evento: "iniciar_viaje", estado_esperado: "asignada" }
  );
  assert.equal(replay.ok, true);
  if (replay.ok && viaje.ok) {
    assert.equal(replay.data.historial.length, viaje.data.historial.length);
  }

  const conflicto = transicionarOtMock(
    OT_CARLOS,
    CARLOS,
    "test-ots-tecnico-conflicto-0001",
    { evento: "iniciar_trabajo", estado_esperado: "asignada" }
  );
  assert.equal(conflicto.ok, false);
  if (!conflicto.ok) {
    assert.equal(conflicto.status, 409);
    assert.equal(conflicto.body.codigo, "estado_conflicto");
    assert.equal(conflicto.body.estado_actual, "en_camino");
  }

  const ajeno = transicionarOtMock(
    OT_CARLOS,
    ANDREA,
    "test-ots-tecnico-ajeno-0001",
    { evento: "iniciar_trabajo", estado_esperado: "en_camino" }
  );
  assert.equal(ajeno.ok, false);
  if (!ajeno.ok) assert.equal(ajeno.status, 403);

  const admin = transicionarOtMock(
    OT_CARLOS,
    ADMIN,
    "test-ots-tecnico-admin-0001",
    { evento: "iniciar_trabajo", estado_esperado: "en_camino" }
  );
  assert.equal(admin.ok, false);
  if (!admin.ok) assert.equal(admin.status, 403);

  const gestion = transicionarOtMock(
    OT_CARLOS,
    CARLOS,
    "test-ots-tecnico-gestion-0001",
    { evento: "finalizar", estado_esperado: "en_camino" }
  );
  assert.equal(gestion.ok, false);
  if (!gestion.ok) assert.equal(gestion.status, 403);

  const trabajo = transicionarOtMock(
    OT_CARLOS,
    CARLOS,
    "test-ots-tecnico-trabajo-0001",
    { evento: "iniciar_trabajo", estado_esperado: "en_camino" }
  );
  assert.equal(trabajo.ok, true);
  if (trabajo.ok) {
    assert.equal(trabajo.data.estado, "en_ejecucion");
    assert.ok(trabajo.data.ultima_ejecucion);
    assert.equal(trabajo.data.historial.at(-1)?.evento, "iniciar_trabajo");
  }

  const incompleta = transicionarOtMock(
    OT_CARLOS,
    CARLOS,
    "test-ots-tecnico-invalida-0001",
    { evento: "completar_trabajo", estado_esperado: "en_camino" }
  );
  assert.equal(incompleta.ok, false);
  if (!incompleta.ok) {
    assert.equal(incompleta.status, 409);
    assert.equal(incompleta.body.estado_actual, "en_ejecucion");
  }

  const completar = transicionarOtMock(
    OT_CARLOS,
    CARLOS,
    "test-ots-tecnico-completar-0001",
    { evento: "completar_trabajo", estado_esperado: "en_ejecucion" }
  );
  assert.equal(completar.ok, true);
  if (completar.ok) {
    assert.equal(completar.data.estado, "pendiente_conformidad");
    const ejecucion = completar.data.ultima_ejecucion;
    assert.ok(ejecucion && typeof ejecucion === "object" && "cerrada_en" in ejecucion);
    assert.ok(ejecucion.cerrada_en);
  }
});

test("mock transiciones: rechaza Idempotency-Key ausente o reutilizada", () => {
  const sinClave = transicionarOtMock(OT_ANDREA, ANDREA, null, {
    evento: "iniciar_viaje",
    estado_esperado: "en_ejecucion",
  });
  assert.equal(sinClave.ok, false);
  if (!sinClave.ok) assert.equal(sinClave.status, 400);

  const reutilizada = transicionarOtMock(
    OT_CARLOS,
    CARLOS,
    "test-ots-tecnico-viaje-0001",
    { evento: "iniciar_trabajo", estado_esperado: "en_camino" }
  );
  assert.equal(reutilizada.ok, false);
  if (!reutilizada.ok) {
    assert.equal(reutilizada.status, 409);
    assert.equal(reutilizada.body.codigo, "idempotencia_conflicto");
  }
});
