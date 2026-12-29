import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  construirConformidadRequest,
  isConformidadResultado,
  requiereComentarioConformidad,
  requiereFirmaConformidad,
  validarConformidadFormulario,
} from "../lib/conformidad-reglas.ts";
import {
  PNG_MIME_TYPE,
  generarPngFirma,
  tieneFirmaPngHeader,
} from "../lib/firma-png.ts";
import {
  ApiConflictError,
  ApiHttpError,
  postConformidad,
} from "../lib/api/ots-tecnico-client.ts";
import {
  obtenerOtMock,
  obtenerRutaFirmaMock,
  registrarConformidadMock,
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
const OT_FINALIZADA_CARLOS = "00000000-0000-0000-0000-000000000603";
const EJECUCION_ANDREA_SEED = "00000000-0000-0000-0000-000000000901";

// PNG 1x1 transparente real en base64 (incluye firma de 8 bytes PNG).
const PNG_1X1_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
const PNG_1X1_BYTES = Uint8Array.from(Buffer.from(PNG_1X1_BASE64, "base64"));

function nuevaKey() {
  return globalThis.crypto.randomUUID();
}

function leerDetalleObligatorio(otId, perfil) {
  const res = obtenerOtMock(otId, perfil);
  assert.equal(res.ok, true, res.ok ? undefined : res.body.mensaje);
  return res.data;
}

/** Lleva la OT por las transiciones reales de campo hasta `pendiente_conformidad`. */
function asegurarPendienteConformidad(otId, perfil) {
  for (let paso = 0; paso < 5; paso += 1) {
    const detalle = leerDetalleObligatorio(otId, perfil);
    if (detalle.estado === "pendiente_conformidad") return detalle;
    const evento =
      detalle.estado === "asignada"
        ? "iniciar_viaje"
        : detalle.estado === "en_camino"
          ? "iniciar_trabajo"
          : detalle.estado === "en_ejecucion"
            ? "completar_trabajo"
            : null;
    assert.ok(evento, `No se puede avanzar desde ${detalle.estado}`);
    const tr = transicionarOtMock(otId, perfil, nuevaKey(), {
      evento,
      estado_esperado: detalle.estado,
    });
    assert.equal(tr.ok, true, tr.ok ? undefined : tr.body.mensaje);
  }
  throw new Error("No se llegó a pendiente_conformidad en 5 pasos");
}

function leerFuente(relativo) {
  return readFileSync(new URL(relativo, import.meta.url), "utf8");
}

// ---------------------------------------------------------------------------
// 4.1 — Formulario de conformidad (reglas y payload)
// ---------------------------------------------------------------------------

test("4.1 validación de resultado y reglas condicionales (firma / comentario D8)", () => {
  for (const r of [
    "conforme",
    "conforme_con_observaciones",
    "no_conforme",
    "sin_firma",
  ]) {
    assert.equal(isConformidadResultado(r), true);
  }
  assert.equal(isConformidadResultado("finalizada"), false);
  assert.equal(isConformidadResultado(undefined), false);

  assert.equal(requiereFirmaConformidad("conforme"), true);
  assert.equal(requiereFirmaConformidad("conforme_con_observaciones"), true);
  assert.equal(requiereFirmaConformidad("no_conforme"), false);
  assert.equal(requiereFirmaConformidad("sin_firma"), false);

  assert.equal(requiereComentarioConformidad("sin_firma"), true);
  assert.equal(requiereComentarioConformidad("no_conforme"), true);
  assert.equal(requiereComentarioConformidad("conforme"), false);
  assert.equal(requiereComentarioConformidad("conforme_con_observaciones"), false);
});

test("4.1 conforme exige firma y sin_firma/no_conforme exigen comentario", () => {
  const base = {
    firmanteNombre: "  Lucía Pardo  ",
    firmanteCargo: " Jefa de operaciones ",
    comentario: "",
    tieneFirma: false,
  };

  for (const resultado of ["conforme", "conforme_con_observaciones"]) {
    const sinFirma = validarConformidadFormulario({ ...base, resultado });
    assert.equal(sinFirma.valido, false);
    assert.ok(sinFirma.errores.firma);
    const conFirma = validarConformidadFormulario({
      ...base,
      resultado,
      tieneFirma: true,
    });
    assert.equal(conFirma.valido, true);
  }

  for (const resultado of ["sin_firma", "no_conforme"]) {
    const sinComentario = validarConformidadFormulario({
      ...base,
      firmanteNombre: "",
      firmanteCargo: "",
      resultado,
      comentario: "   ",
    });
    assert.equal(sinComentario.valido, false);
    assert.ok(sinComentario.errores.comentario);

    const conComentario = validarConformidadFormulario({
      ...base,
      firmanteNombre: "",
      firmanteCargo: "",
      resultado,
      comentario: "Cliente ausente en sitio",
    });
    assert.equal(conComentario.valido, true);
  }
});

test("4.1 construirConformidadRequest arma JSON según contrato y nunca envía firma en sin_firma", () => {
  const conforme = construirConformidadRequest(
    {
      resultado: "conforme",
      firmanteNombre: "  Ana  ",
      firmanteCargo: "  Supervisora ",
      comentario: "  Todo OK  ",
    },
    `data:image/png;base64,${PNG_1X1_BASE64}`
  );
  assert.deepEqual(conforme, {
    resultado: "conforme",
    firmante_nombre: "Ana",
    firmante_cargo: "Supervisora",
    comentario: "Todo OK",
    firma_base64: PNG_1X1_BASE64,
  });

  const sinFirma = construirConformidadRequest(
    {
      resultado: "sin_firma",
      firmanteNombre: "",
      firmanteCargo: "   ",
      comentario: "  No estuvo el cliente ",
    },
    PNG_1X1_BASE64
  );
  assert.deepEqual(sinFirma, {
    resultado: "sin_firma",
    comentario: "No estuvo el cliente",
  });
  assert.equal("firma_base64" in sinFirma, false);
});

// ---------------------------------------------------------------------------
// 4.2 — Firma en canvas y generación de PNG en memoria
// ---------------------------------------------------------------------------

test("4.2 generarPngFirma usa canvas.toBlob image/png y produce PNG + base64 en memoria", async () => {
  let mimeSolicitado = null;
  let llamadas = 0;
  const canvasFalso = {
    toBlob(callback, mime) {
      llamadas += 1;
      mimeSolicitado = mime;
      callback(new Blob([PNG_1X1_BYTES], { type: mime }));
    },
  };

  const generado = await generarPngFirma(canvasFalso);
  assert.equal(llamadas, 1);
  assert.equal(mimeSolicitado, "image/png");
  assert.equal(PNG_MIME_TYPE, "image/png");
  assert.equal(generado.blob.type, "image/png");
  assert.equal(generado.bytes, PNG_1X1_BYTES.byteLength);

  const bytesDecodificados = Uint8Array.from(Buffer.from(generado.base64, "base64"));
  assert.equal(tieneFirmaPngHeader(bytesDecodificados), true);
  assert.deepEqual(Buffer.from(generado.base64, "base64"), Buffer.from(PNG_1X1_BYTES));
});

test("4.2 generarPngFirma rechaza si canvas.toBlob no genera PNG", async () => {
  await assert.rejects(() =>
    generarPngFirma({ toBlob(callback) { callback(null); } })
  );
});

test("4.2 cableado UI: canvas pointer events, limpiar, PNG en memoria sin base64 en storage", () => {
  const panel = leerFuente(
    "../app/tecnico/ots/[id]/_components/conformidad-panel.tsx"
  );
  const firmaLib = leerFuente("../lib/firma-png.ts");

  assert.match(panel, /<canvas/);
  assert.match(panel, /onPointerDown=\{onPointerDown\}/);
  assert.match(panel, /onPointerMove=\{onPointerMove\}/);
  assert.match(panel, /onPointerUp=\{finalizarTrazo\}/);
  assert.match(panel, /touch-none/);
  assert.match(panel, /Limpiar/);
  assert.match(panel, /generarPngActual/);
  assert.match(panel, /URL\.createObjectURL\(generado\.blob\)/);

  assert.match(firmaLib, /canvas\.toBlob/);
  assert.match(firmaLib, /"image\/png"/);

  // Nunca persistir la firma en localStorage/sessionStorage/IndexedDB del navegador.
  assert.doesNotMatch(panel, /localStorage|sessionStorage|indexedDB/);
});

// ---------------------------------------------------------------------------
// 4.3 — Cliente HTTP postConformidad
// ---------------------------------------------------------------------------

test("4.3 postConformidad envía POST JSON a /api/v1/ejecuciones/{id}/conformidad con Idempotency-Key", async () => {
  const originalFetch = globalThis.fetch;
  const llamadas = [];
  const respuestaMock = {
    id: nuevaKey(),
    ejecucion_id: EJECUCION_ANDREA_SEED,
    resultado: "conforme",
    firmante_nombre: "Lucía",
    firmante_cargo: "Jefa",
    comentario: null,
    firma_url: null,
    registrada_en: new Date().toISOString(),
  };

  globalThis.fetch = async (url, init) => {
    llamadas.push({ url, init });
    return new Response(JSON.stringify(respuestaMock), {
      status: 201,
      headers: { "Content-Type": "application/json" },
    });
  };

  try {
    const data = await postConformidad(
      EJECUCION_ANDREA_SEED,
      {
        resultado: "conforme",
        firmante_nombre: "Lucía",
        firmante_cargo: "Jefa",
        firma_base64: PNG_1X1_BASE64,
      },
      { idempotencyKey: "conformidad-test-key-001" }
    );
    assert.deepEqual(data, respuestaMock);
    assert.equal(llamadas.length, 1);
    assert.equal(
      llamadas[0].url,
      `/api/v1/ejecuciones/${EJECUCION_ANDREA_SEED}/conformidad`
    );
    assert.equal(llamadas[0].init.method, "POST");
    assert.equal(llamadas[0].init.headers["Idempotency-Key"], "conformidad-test-key-001");
    assert.equal(llamadas[0].init.headers["Content-Type"], "application/json");
    const bodyEnviado = JSON.parse(llamadas[0].init.body);
    assert.equal(bodyEnviado.resultado, "conforme");
    assert.equal(bodyEnviado.firma_base64, PNG_1X1_BASE64);

    // Genera Idempotency-Key automática válida (8..128) cuando no se pasa.
    await postConformidad(EJECUCION_ANDREA_SEED, { resultado: "sin_firma", comentario: "x" });
    const autoKey = llamadas[1].init.headers["Idempotency-Key"];
    assert.equal(typeof autoKey, "string");
    assert.ok(autoKey.length >= 8 && autoKey.length <= 128);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("4.3 postConformidad lanza ApiConflictError en 409 y ApiHttpError en 400", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () =>
    new Response(
      JSON.stringify({
        codigo: "conformidad_ya_registrada",
        mensaje: "Ya existe conformidad.",
        estado_actual: "pendiente_conformidad",
      }),
      { status: 409, headers: { "Content-Type": "application/json" } }
    );
  try {
    await assert.rejects(
      () => postConformidad(EJECUCION_ANDREA_SEED, { resultado: "sin_firma", comentario: "ok" }),
      (err) => {
        assert.ok(err instanceof ApiConflictError);
        assert.equal(err.status, 409);
        assert.equal(err.estadoActual, "pendiente_conformidad");
        return true;
      }
    );

    globalThis.fetch = async () =>
      new Response(
        JSON.stringify({ codigo: "bad_request", mensaje: "comentario obligatorio" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    await assert.rejects(
      () => postConformidad(EJECUCION_ANDREA_SEED, { resultado: "sin_firma" }),
      (err) => {
        assert.ok(err instanceof ApiHttpError);
        assert.equal(err.status, 400);
        return true;
      }
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

// ---------------------------------------------------------------------------
// 4.3 — Mock servidor / contrato: permisos, validaciones, idempotencia y estado
// ---------------------------------------------------------------------------

test("4.3 registrarConformidadMock valida 403 permisos, 404 ejecución, 409 estado previo y 400 datos", () => {
  const pre = leerDetalleObligatorio(OT_ANDREA, ANDREA);
  const ejecucionId = pre.ultima_ejecucion?.id ?? EJECUCION_ANDREA_SEED;

  // Técnico no dueño → 403
  const prohibido = registrarConformidadMock(
    ejecucionId,
    CARLOS,
    nuevaKey(),
    { resultado: "sin_firma", comentario: "Motivo válido" }
  );
  assert.equal(prohibido.ok, false);
  assert.equal(prohibido.status, 403);

  // Ejecución inexistente → 404
  const noExiste = registrarConformidadMock(
    nuevaKey(),
    ANDREA,
    nuevaKey(),
    { resultado: "sin_firma", comentario: "Motivo válido" }
  );
  assert.equal(noExiste.ok, false);
  assert.equal(noExiste.status, 404);

  asegurarPendienteConformidad(OT_ANDREA, ANDREA);

  // Casos 400 en OT ya en pendiente_conformidad
  const sinKey = registrarConformidadMock(ejecucionId, ANDREA, null, {
    resultado: "sin_firma",
    comentario: "Motivo",
  });
  assert.equal(sinKey.ok, false);
  assert.equal(sinKey.status, 400);

  const sinComentarioSinFirma = registrarConformidadMock(ejecucionId, ANDREA, nuevaKey(), {
    resultado: "sin_firma",
    comentario: "   ",
  });
  assert.equal(sinComentarioSinFirma.ok, false);
  assert.equal(sinComentarioSinFirma.status, 400);

  const sinComentarioNoConforme = registrarConformidadMock(ejecucionId, ANDREA, nuevaKey(), {
    resultado: "no_conforme",
  });
  assert.equal(sinComentarioNoConforme.ok, false);
  assert.equal(sinComentarioNoConforme.status, 400);

  const sinFirmaPng = registrarConformidadMock(ejecucionId, ANDREA, nuevaKey(), {
    resultado: "conforme",
  });
  assert.equal(sinFirmaPng.ok, false);
  assert.equal(sinFirmaPng.status, 400);

  const pngInvalido = registrarConformidadMock(ejecucionId, ANDREA, nuevaKey(), {
    resultado: "conforme",
    firma_base64: Buffer.from("no soy un png").toString("base64"),
  });
  assert.equal(pngInvalido.ok, false);
  assert.equal(pngInvalido.status, 400);

  // Ningún intento fallido creó conformidad ni cambió el estado.
  const trasFallidos = leerDetalleObligatorio(OT_ANDREA, ANDREA);
  assert.equal(trasFallidos.estado, "pendiente_conformidad");
  assert.equal(trasFallidos.ultima_ejecucion?.conformidad ?? null, null);
});

test("4.3 409 cuando la OT no está en pendiente_conformidad (incluye finalizada)", () => {
  // Llevar OT de Carlos hasta `en_ejecucion` (con ejecución existente, pero OT no en pendiente_conformidad).
  for (let paso = 0; paso < 3; paso += 1) {
    const det = leerDetalleObligatorio(OT_CARLOS, CARLOS);
    if (det.estado === "en_ejecucion") break;
    const evento =
      det.estado === "asignada"
        ? "iniciar_viaje"
        : det.estado === "en_camino"
          ? "iniciar_trabajo"
          : null;
    assert.ok(evento, `Estado inesperado en preparación del test: ${det.estado}`);
    const tr = transicionarOtMock(OT_CARLOS, CARLOS, nuevaKey(), {
      evento,
      estado_esperado: det.estado,
    });
    assert.equal(tr.ok, true, tr.ok ? undefined : tr.body.mensaje);
  }

  const enEjecucion = leerDetalleObligatorio(OT_CARLOS, CARLOS);
  assert.equal(enEjecucion.estado, "en_ejecucion");
  const ejecucionId = enEjecucion.ultima_ejecucion.id;

  const res = registrarConformidadMock(ejecucionId, CARLOS, nuevaKey(), {
    resultado: "sin_firma",
    comentario: "Motivo",
  });
  assert.equal(res.ok, false);
  assert.equal(res.status, 409);
  assert.equal(res.body.estado_actual, "en_ejecucion");

  const fin = leerDetalleObligatorio(OT_FINALIZADA_CARLOS, CARLOS);
  assert.equal(fin.estado, "finalizada");
  const resFinalizada = registrarConformidadMock(
    fin.ultima_ejecucion.id,
    CARLOS,
    nuevaKey(),
    { resultado: "conforme", firma_base64: PNG_1X1_BASE64 }
  );
  assert.equal(resFinalizada.ok, false);
  assert.equal(resFinalizada.status, 409);
});

test("4.3 flujo completo conforme: registra dato, NO cambia estado_actual ni historial, no guarda base64 y es idempotente", () => {
  const pendiente = asegurarPendienteConformidad(OT_ANDREA, ANDREA);
  assert.equal(pendiente.estado, "pendiente_conformidad");
  const ejecucion = pendiente.ultima_ejecucion;
  assert.ok(ejecucion);
  assert.equal(ejecucion.conformidad ?? null, null);
  const historialAntes = pendiente.historial.length;
  const estadoActualizadoEnAntes = pendiente.estado_actualizado_en;

  const key = nuevaKey();
  const body = {
    resultado: "conforme",
    firmante_nombre: "Lucía Pardo",
    firmante_cargo: "Jefa de operaciones",
    comentario: "Trabajo conforme según checklist",
    firma_base64: PNG_1X1_BASE64,
  };

  const creada = registrarConformidadMock(ejecucion.id, ANDREA, key, body);
  assert.equal(creada.ok, true);
  assert.equal(creada.status, 201);
  assert.equal(creada.data.ejecucion_id, ejecucion.id);
  assert.equal(creada.data.resultado, "conforme");
  assert.equal(creada.data.firmante_nombre, "Lucía Pardo");
  assert.equal("firma_base64" in creada.data, false);
  assert.equal("firma_storage_path" in creada.data, false);

  // Ruta lógica de almacenamiento simulada (termina en .png), nunca el base64.
  const rutaLogica = obtenerRutaFirmaMock(creada.data.id);
  assert.equal(typeof rutaLogica, "string");
  assert.ok(rutaLogica.endsWith(".png"));
  assert.equal(rutaLogica.includes(PNG_1X1_BASE64), false);

  // Verificación central: estado_actual sigue pendiente_conformidad y el historial no cambia.
  const despues = leerDetalleObligatorio(OT_ANDREA, ANDREA);
  assert.equal(despues.estado, "pendiente_conformidad");
  assert.equal(despues.historial.length, historialAntes);
  assert.equal(despues.estado_actualizado_en, estadoActualizadoEnAntes);
  assert.equal(despues.historial[despues.historial.length - 1]?.evento, "completar_trabajo");
  assert.equal(despues.ultima_ejecucion.conformidad?.id, creada.data.id);
  assert.equal(JSON.stringify(despues).includes(PNG_1X1_BASE64), false);

  // Reintento con la MISMA Idempotency-Key y mismo contenido → 200 misma conformidad.
  const replay = registrarConformidadMock(ejecucion.id, ANDREA, key, body);
  assert.equal(replay.ok, true);
  assert.equal(replay.status, 200);
  assert.equal(replay.data.id, creada.data.id);

  // Misma key con contenido distinto → 409 idempotencia_conflicto.
  const keyReusadaOtroBody = registrarConformidadMock(ejecucion.id, ANDREA, key, {
    ...body,
    resultado: "conforme_con_observaciones",
  });
  assert.equal(keyReusadaOtroBody.ok, false);
  assert.equal(keyReusadaOtroBody.status, 409);
  assert.equal(keyReusadaOtroBody.body.codigo, "idempotencia_conflicto");

  // Otra key nueva cuando ya hay conformidad → 409 sin duplicar ni cambiar estado.
  const duplicada = registrarConformidadMock(ejecucion.id, ANDREA, nuevaKey(), body);
  assert.equal(duplicada.ok, false);
  assert.equal(duplicada.status, 409);

  const finalMock = leerDetalleObligatorio(OT_ANDREA, ANDREA);
  assert.equal(finalMock.estado, "pendiente_conformidad");
  assert.equal(finalMock.ultima_ejecucion.conformidad?.id, creada.data.id);
  assert.equal(finalMock.historial.length, historialAntes);
});

test("4.3 flujo sin_firma desde asignada (ejecución creada en memoria): exige motivo, no guarda firma y mantiene pendiente_conformidad", () => {
  const pendiente = asegurarPendienteConformidad(OT_CARLOS, CARLOS);
  assert.equal(pendiente.estado, "pendiente_conformidad");
  const ejecucion = pendiente.ultima_ejecucion;
  assert.ok(ejecucion);
  const historialAntes = pendiente.historial.length;

  // Aunque el body traiga firma_base64, para sin_firma no se almacena archivo de firma.
  const res = registrarConformidadMock(ejecucion.id, CARLOS, nuevaKey(), {
    resultado: "sin_firma",
    comentario: "Cliente ausente; se deja aviso en portería.",
    firma_base64: PNG_1X1_BASE64,
  });
  assert.equal(res.ok, true, res.ok ? undefined : res.body.mensaje);
  assert.equal(res.status, 201);
  assert.equal(res.data.resultado, "sin_firma");
  assert.equal(res.data.comentario, "Cliente ausente; se deja aviso en portería.");
  assert.equal(obtenerRutaFirmaMock(res.data.id), null);

  const despues = leerDetalleObligatorio(OT_CARLOS, CARLOS);
  assert.equal(despues.estado, "pendiente_conformidad");
  assert.equal(despues.historial.length, historialAntes);
  assert.equal(despues.ultima_ejecucion.conformidad?.resultado, "sin_firma");
});

// ---------------------------------------------------------------------------
// 4.3 — Cableado estático UI + Route Handler (sin acciones admin de cierre)
// ---------------------------------------------------------------------------

test("4.3 cableado UI y Route Handler: montaje en pendiente_conformidad, confirmación y sin cierre desde técnico", () => {
  const screen = leerFuente(
    "../app/tecnico/ots/[id]/_components/ot-detalle-screen.tsx"
  );
  const panel = leerFuente(
    "../app/tecnico/ots/[id]/_components/conformidad-panel.tsx"
  );
  const ruta = leerFuente(
    "../app/api/v1/ejecuciones/[ejecucionId]/conformidad/route.ts"
  );
  const cliente = leerFuente("../lib/api/ots-tecnico-client.ts");

  assert.match(screen, /detalle\.estado === "pendiente_conformidad"/);
  assert.match(screen, /<ConformidadPanel/);
  assert.match(screen, /puedeRegistrar=\{esDueno\}/);
  assert.match(screen, /onDetalleActualizado=\{setDetalle\}/);

  assert.match(panel, /postConformidad\(/);
  assert.match(panel, /fetchOtDetalle\(/);
  assert.match(panel, /estadoDespues ===\s*confirmacionRegistro\.estadoPrevio/);
  assert.match(panel, /confirmarYEnviar/);
  assert.match(panel, /instanceof ApiConflictError/);
  assert.doesNotMatch(panel, /postTransicionOt\(/);
  assert.doesNotMatch(panel, /\b(finalizar|cierre_sin_firma|rechazo_conformidad)\b/);

  assert.match(cliente, /export async function postConformidad\(/);
  assert.match(cliente, /\/conformidad`/);
  assert.match(cliente, /"Idempotency-Key": idempotencyKey/);

  assert.match(ruta, /export async function POST\(/);
  assert.match(ruta, /checkRemoteModeError\(\)/);
  assert.match(ruta, /getSessionPerfil\(\)/);
  assert.match(ruta, /registrarConformidadMock\(/);
  assert.match(ruta, /request\.headers\.get\("Idempotency-Key"\)/);
});
