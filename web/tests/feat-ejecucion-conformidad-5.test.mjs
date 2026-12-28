import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";

const WEB_DIR = fileURLToPath(new URL("..", import.meta.url));

const MODULE_URLS = {
  mock: new URL("../lib/api/ots-tecnico-mock.ts", import.meta.url).href,
  client: new URL("../lib/api/ots-tecnico-client.ts", import.meta.url).href,
  puertas: new URL("../lib/ejecucion-puertas.ts", import.meta.url).href,
  reglas: new URL("../lib/conformidad-reglas.ts", import.meta.url).href,
  firma: new URL("../lib/firma-png.ts", import.meta.url).href,
  tipos: new URL("../lib/api/openapi-types.ts", import.meta.url).href,
};

const PRELUDE = `
import assert from "node:assert/strict";
import * as mock from ${JSON.stringify(MODULE_URLS.mock)};
import {
  ApiConflictError,
  ApiHttpError,
  fetchMisOts,
  fetchOtDetalle,
  generateIdempotencyKey,
  postConformidad,
  postTransicionOt,
  subirEvidencia,
} from ${JSON.stringify(MODULE_URLS.client)};
import { evaluarPuertasCompletarTrabajo } from ${JSON.stringify(MODULE_URLS.puertas)};
import {
  construirConformidadRequest,
  validarConformidadFormulario,
} from ${JSON.stringify(MODULE_URLS.reglas)};
import { generarPngFirma, tieneFirmaPngHeader } from ${JSON.stringify(MODULE_URLS.firma)};
import { TRANSICIONES_GESTION } from ${JSON.stringify(MODULE_URLS.tipos)};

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
const PNG_1X1_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
const PNG_1X1_BYTES = Uint8Array.from(Buffer.from(PNG_1X1_BASE64, "base64"));

// Simula el trazo dibujado en el <canvas> de ConformidadPanel: toBlob("image/png", cb)
// devuelve un Blob PNG real en memoria, igual que el navegador.
function canvasConFirma() {
  return {
    toBlob(callback, mimeType) {
      assert.equal(mimeType, "image/png");
      callback(new Blob([PNG_1X1_BYTES], { type: mimeType }));
    },
  };
}

/**
 * Transporte HTTP simulado: ejecuta el fetch real del cliente (ots-tecnico-client.ts)
 * enrutando URL, método, headers Idempotency-Key y body JSON/multipart a los mismos
 * mocks que usan las Route Handlers de app/api/v1. Registra todas las peticiones.
 */
function instalarTransporteHttp(perfil, llamadas) {
  globalThis.fetch = async (input, init = {}) => {
    const rawUrl =
      typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const url = new URL(rawUrl, "http://localhost:3000");
    const method = (init.method ?? "GET").toUpperCase();
    const headers = new Headers(init.headers ?? {});
    const key = headers.get("Idempotency-Key");

    let m = null;
    let result = null;
    if (method === "POST" && (m = url.pathname.match(/^\\/api\\/v1\\/ots\\/([^/]+)\\/transiciones$/))) {
      result = mock.transicionarOtMock(
        decodeURIComponent(m[1]),
        perfil,
        key,
        JSON.parse(String(init.body))
      );
    } else if (
      method === "POST" &&
      (m = url.pathname.match(/^\\/api\\/v1\\/ejecuciones\\/([^/]+)\\/evidencias$/))
    ) {
      const fd = init.body;
      const archivo = fd.get("archivo");
      const capturada = fd.get("capturada_en");
      result = mock.subirEvidenciaMock(decodeURIComponent(m[1]), perfil, key, {
        archivo:
          archivo && typeof archivo.size === "number"
            ? {
                nombre: typeof archivo.name === "string" ? archivo.name : "evidencia.png",
                mimeType: archivo.type || "application/octet-stream",
                bytes: archivo.size,
              }
            : null,
        capturadaEn: typeof capturada === "string" ? capturada : null,
      });
    } else if (
      method === "POST" &&
      (m = url.pathname.match(/^\\/api\\/v1\\/ejecuciones\\/([^/]+)\\/conformidad$/))
    ) {
      result = mock.registrarConformidadMock(
        decodeURIComponent(m[1]),
        perfil,
        key,
        JSON.parse(String(init.body))
      );
    } else if (method === "GET" && (m = url.pathname.match(/^\\/api\\/v1\\/ots\\/([^/]+)$/))) {
      result = mock.obtenerOtMock(decodeURIComponent(m[1]), perfil);
    } else if (method === "GET" && url.pathname === "/api/v1/me/ots") {
      result = mock.listarMisOtsMock(perfil.id, {
        desde: url.searchParams.get("desde"),
        hasta: url.searchParams.get("hasta"),
        estado: url.searchParams.get("estado"),
        page: url.searchParams.get("page"),
        page_size: url.searchParams.get("page_size"),
      });
    } else {
      throw new Error("Ruta no prevista en transporte simulado: " + method + " " + url.pathname);
    }

    llamadas.push({ method, path: url.pathname, body: init.body ?? null });
    const payload = result.ok ? result.data : result.body;
    return new Response(JSON.stringify(payload), {
      status: result.status,
      headers: { "Content-Type": "application/json" },
    });
  };
}

// Simula la edición local del checklist en EjecucionPanel (estado local del cliente
// según design.md / spec.md: "Guardado local", sin PATCH persistente en demo).
function completarChecklistLocal(checklist) {
  return checklist.map((item, idx) => {
    if (idx === 0) {
      return {
        ...item,
        resultado: "N/A",
        valor: null,
        observacion: "No aplica por configuración del equipo en sitio",
      };
    }
    if (item.tipo === "numero") {
      return { ...item, resultado: "220", valor: 220, observacion: null };
    }
    if (item.tipo === "booleano") {
      return { ...item, resultado: "si", valor: null, observacion: null };
    }
    return {
      ...item,
      resultado: "Verificado sin novedades",
      valor: null,
      observacion: null,
    };
  });
}

async function llevarCarlosAPendienteConformidad(llamadas) {
  const viaje = await postTransicionOt(OT_CARLOS, {
    evento: "iniciar_viaje",
    estado_esperado: "asignada",
  });
  assert.equal(viaje.estado, "en_camino");
  const trabajo = await postTransicionOt(OT_CARLOS, {
    evento: "iniciar_trabajo",
    estado_esperado: "en_camino",
  });
  assert.equal(trabajo.estado, "en_ejecucion");
  assert.ok(trabajo.ultima_ejecucion, "iniciar_trabajo debe crear ultima_ejecucion");
  const checklistLocal = completarChecklistLocal(trabajo.ultima_ejecucion.checklist);
  const puertas = evaluarPuertasCompletarTrabajo({
    checklist: checklistLocal,
    notas: "Intervención realizada según procedimiento.",
    observaciones: "",
  });
  assert.equal(puertas.cumple, true);
  const completada = await postTransicionOt(OT_CARLOS, {
    evento: "completar_trabajo",
    estado_esperado: "en_ejecucion",
  });
  assert.equal(completada.estado, "pendiente_conformidad");
  return { trabajo, checklistLocal, completada };
}

function fotoEnDetalle(otId, perfil = CARLOS) {
  const res = mock.obtenerOtMock(otId, perfil);
  assert.equal(res.ok, true, res.ok ? undefined : res.body.mensaje);
  return res.data;
}
`;

function runInFreshProcess(body) {
  const script = `${PRELUDE}\n(async () => {\n${body}\n})().catch((err) => {\n  console.error(err && err.stack ? err.stack : String(err));\n  process.exit(1);\n});\n`;
  const res = spawnSync(process.execPath, ["--input-type=module", "-e", script], {
    cwd: WEB_DIR,
    encoding: "utf8",
    env: { ...process.env, NODE_NO_WARNINGS: "1" },
    timeout: 60000,
  });
  if (res.error) throw res.error;
  assert.equal(
    res.status,
    0,
    `Subproceso falló (exit ${res.status}).\nSTDOUT:\n${res.stdout}\nSTDERR:\n${res.stderr}`
  );
  return res.stdout.trim();
}

function leerFuente(relativo) {
  return readFileSync(new URL(relativo, import.meta.url), "utf8");
}

// ---------------------------------------------------------------------------
// 5.1 Probar flujo completo: ejecución → completar → conformidad (online)
// ---------------------------------------------------------------------------

test("5.1 flujo completo online vía cliente HTTP: asignada → en_camino → en_ejecucion → completar → conformidad", () => {
  const salida = runInFreshProcess(`
    const llamadas = [];
    instalarTransporteHttp(CARLOS, llamadas);

    const inicial = await fetchOtDetalle(OT_CARLOS);
    assert.equal(inicial.estado, "asignada");
    assert.equal(inicial.ultima_ejecucion, null);

    // 1) Transición a en_camino y luego en_ejecucion (crea ejecución con snapshot).
    await postTransicionOt(OT_CARLOS, { evento: "iniciar_viaje", estado_esperado: "asignada" });
    const enEjecucion = await postTransicionOt(OT_CARLOS, {
      evento: "iniciar_trabajo",
      estado_esperado: "en_camino",
    });
    assert.equal(enEjecucion.estado, "en_ejecucion");
    const ejecucion = enEjecucion.ultima_ejecucion;
    assert.ok(ejecucion && ejecucion.id);
    assert.equal(ejecucion.ot_id, OT_CARLOS);
    assert.equal(ejecucion.numero_ejecucion, 1);
    assert.ok(ejecucion.checklist.length > 0, "snapshot de checklist creado desde plantilla");
    assert.ok(ejecucion.checklist.every((c) => c.resultado === null));
    assert.equal(ejecucion.cerrada_en, null);
    assert.equal(ejecucion.conformidad, null);
    assert.deepEqual(ejecucion.evidencias, []);

    // Scenario: No cumple checklist o falta nota -> puertas bloquean en cliente.
    const recienCreada = evaluarPuertasCompletarTrabajo({
      checklist: ejecucion.checklist,
      notas: "",
      observaciones: "",
    });
    assert.equal(recienCreada.cumple, false);
    assert.equal(recienCreada.checklistOk, false);
    assert.ok(recienCreada.motivosBloqueo.length >= 2);

    const parcial = completarChecklistLocal(ejecucion.checklist);
    parcial[parcial.length - 1] = { ...parcial[parcial.length - 1], resultado: null, valor: null, observacion: null };
    if (parcial.length === 1) parcial[0] = { ...parcial[0], resultado: null };
    const pParcial = evaluarPuertasCompletarTrabajo({ checklist: parcial, notas: "Avance" });
    assert.equal(pParcial.cumple, false);
    assert.ok(pParcial.itemsPendientes >= 1);

    const checklistLocal = completarChecklistLocal(ejecucion.checklist);
    const naSinJustificar = checklistLocal.map((it, idx) =>
      idx === 0 ? { ...it, resultado: "N/A", valor: null, observacion: "   " } : it
    );
    const pNaInvalido = evaluarPuertasCompletarTrabajo({ checklist: naSinJustificar, notas: "Nota" });
    assert.equal(pNaInvalido.cumple, false);
    assert.equal(pNaInvalido.naSinJustificar, 1);

    const pSinNotas = evaluarPuertasCompletarTrabajo({
      checklist: checklistLocal,
      notas: "   ",
      observaciones: null,
    });
    assert.equal(pSinNotas.cumple, false);
    assert.equal(pSinNotas.tieneNotaUObservacion, false);

    // Scenario: Foto omitida -> sin evidencias aún, el checklist completo + nota ya cumple.
    const pSinFotos = evaluarPuertasCompletarTrabajo({
      checklist: checklistLocal,
      notas: "Se realizó mantenimiento preventivo completo.",
      observaciones: "Equipo operando dentro de parámetros.",
    });
    assert.equal(pSinFotos.cumple, true);
    assert.equal(pSinFotos.fotosBloquean, false);

    // Evidencia fotográfica subida online antes de cerrar (opcional, no bloqueante).
    const evidencia = await subirEvidencia(
      ejecucion.id,
      new File([PNG_1X1_BYTES], "evidencia-panel.png", { type: "image/png" }),
      { capturadaEn: new Date().toISOString() }
    );
    assert.equal(evidencia.ejecucion_id, ejecucion.id);
    assert.equal(evidencia.mime_type, "image/png");
    assert.ok(evidencia.bytes > 0);

    // Firma PNG generada en memoria desde canvas (como hace ConformidadPanel).
    const firmaPng = await generarPngFirma(canvasConFirma());
    assert.equal(firmaPng.blob.type, "image/png");
    assert.ok(tieneFirmaPngHeader(new Uint8Array(await firmaPng.blob.arrayBuffer())));
    assert.equal(firmaPng.bytes > 8, true);

    // 2) completar_trabajo -> pendiente_conformidad y cierre de ejecución.
    const completada = await postTransicionOt(OT_CARLOS, {
      evento: "completar_trabajo",
      estado_esperado: "en_ejecucion",
    });
    assert.equal(completada.estado, "pendiente_conformidad");
    assert.ok(completada.ultima_ejecucion.cerrada_en);
    assert.equal(completada.ultima_ejecucion.conformidad, null);
    assert.equal(completada.ultima_ejecucion.evidencias.length, 1);
    const ultimoH = completada.historial.at(-1);
    assert.equal(ultimoH.evento, "completar_trabajo");
    assert.equal(ultimoH.estado_anterior, "en_ejecucion");
    assert.equal(ultimoH.estado_nuevo, "pendiente_conformidad");

    // La ejecución cerrada ya no admite más evidencias (409 ejecucion_cerrada).
    await assert.rejects(
      subirEvidencia(
        ejecucion.id,
        new File([PNG_1X1_BYTES], "tarde.png", { type: "image/png" })
      ),
      (err) =>
        err instanceof ApiConflictError &&
        err.status === 409 &&
        err.codigo === "ejecucion_cerrada"
    );

    // 3) Conformidad online (secuencia exacta de ConformidadPanel.confirmarYEnviar).
    const transicionesAntesDeConformidad = llamadas.filter((l) =>
      l.path.endsWith("/transiciones")
    ).length;
    assert.equal(transicionesAntesDeConformidad, 3);

    const datosFormulario = {
      resultado: "conforme",
      firmanteNombre: "Lucía Pardo",
      firmanteCargo: "Jefa de operaciones",
      comentario: "Cliente conforme con el servicio",
    };
    const val = validarConformidadFormulario({ ...datosFormulario, tieneFirma: true });
    assert.equal(val.valido, true);
    const payload = construirConformidadRequest(datosFormulario, firmaPng.base64);

    const estadoPrevio = completada.estado;
    const registrada = await postConformidad(ejecucion.id, payload);
    assert.equal(registrada.ejecucion_id, ejecucion.id);
    assert.equal(registrada.resultado, "conforme");
    assert.equal(registrada.firmante_nombre, "Lucía Pardo");
    assert.equal("firma_base64" in registrada, false);

    const detalleRefrescado = await fetchOtDetalle(OT_CARLOS);
    const estadoDespues = detalleRefrescado.estado;
    assert.equal(estadoDespues, estadoPrevio);
    assert.equal(estadoDespues, "pendiente_conformidad");
    assert.equal(detalleRefrescado.ultima_ejecucion.conformidad.id, registrada.id);

    // Conformidad NO disparó ninguna llamada adicional a /transiciones.
    assert.equal(
      llamadas.filter((l) => l.path.endsWith("/transiciones")).length,
      transicionesAntesDeConformidad
    );
    assert.ok(llamadas.some((l) => l.path === "/api/v1/ejecuciones/" + ejecucion.id + "/conformidad"));

    const misOts = await fetchMisOts();
    const resumen = misOts.items.find((o) => o.id === OT_CARLOS);
    assert.equal(resumen.estado, "pendiente_conformidad");

    console.log(JSON.stringify({ ok: true, resultado: registrada.resultado, estado: estadoDespues }));
  `);
  const resumen = JSON.parse(salida.split("\n").at(-1));
  assert.equal(resumen.ok, true);
  assert.equal(resumen.resultado, "conforme");
  assert.equal(resumen.estado, "pendiente_conformidad");
});

test("5.1 flujo online sin fotos sobre OT en_ejecucion del seed (fotos omitidas no bloquean)", () => {
  runInFreshProcess(`
    const llamadas = [];
    instalarTransporteHttp(ANDREA, llamadas);

    const antes = await fetchOtDetalle(OT_ANDREA);
    assert.equal(antes.estado, "en_ejecucion");
    const ejecucion = antes.ultima_ejecucion;
    assert.ok(ejecucion);
    assert.equal(ejecucion.evidencias.length, 0);

    const puertas = evaluarPuertasCompletarTrabajo({
      checklist: ejecucion.checklist,
      notas: ejecucion.notas,
      observaciones: ejecucion.observaciones,
    });
    assert.equal(puertas.cumple, true);
    assert.equal(puertas.fotosBloquean, false);

    const completada = await postTransicionOt(OT_ANDREA, {
      evento: "completar_trabajo",
      estado_esperado: "en_ejecucion",
    });
    assert.equal(completada.estado, "pendiente_conformidad");
    assert.ok(completada.ultima_ejecucion.cerrada_en);

    const firmaPng = await generarPngFirma(canvasConFirma());
    const payload = construirConformidadRequest(
      {
        resultado: "conforme_con_observaciones",
        firmanteNombre: "Pedro Gómez",
        firmanteCargo: "Supervisor de planta",
        comentario: "Conforme; programar cambio de filtro en próximo servicio.",
      },
      firmaPng.base64
    );
    const conformidad = await postConformidad(ejecucion.id, payload);
    assert.equal(conformidad.resultado, "conforme_con_observaciones");
    assert.equal(conformidad.ejecucion_id, ejecucion.id);

    const final = await fetchOtDetalle(OT_ANDREA);
    assert.equal(final.estado, "pendiente_conformidad");
    assert.equal(final.ultima_ejecucion.conformidad.id, conformidad.id);
    assert.equal(final.ultima_ejecucion.evidencias.length, 0, "se completó y conformó sin fotos");
  `);
});

function scriptVarianteResultado(resultado) {
  return `
    const llamadas = [];
    instalarTransporteHttp(CARLOS, llamadas);
    const { completada } = await llevarCarlosAPendienteConformidad(llamadas);
    const ejecucionId = completada.ultima_ejecucion.id;
    const historialBase = structuredClone(completada.historial);

    // Primero verificamos las validaciones negativas del servidor en este resultado.
    if (${JSON.stringify(resultado)} === "conforme" || ${JSON.stringify(resultado)} === "conforme_con_observaciones") {
      await assert.rejects(
        postConformidad(ejecucionId, { resultado: ${JSON.stringify(resultado)} }),
        (err) => err instanceof ApiHttpError && err.status === 400
      );
      assert.equal(fotoEnDetalle(OT_CARLOS).estado, "pendiente_conformidad");
    }
    if (${JSON.stringify(resultado)} === "no_conforme" || ${JSON.stringify(resultado)} === "sin_firma") {
      await assert.rejects(
        postConformidad(ejecucionId, { resultado: ${JSON.stringify(resultado)}, comentario: "   " }),
        (err) => err instanceof ApiHttpError && err.status === 400
      );
      assert.equal(fotoEnDetalle(OT_CARLOS).estado, "pendiente_conformidad");
    }
    assert.deepEqual(fotoEnDetalle(OT_CARLOS).historial, historialBase);

    const firmaPng = await generarPngFirma(canvasConFirma());
    const datos = {
      resultado: ${JSON.stringify(resultado)},
      firmanteNombre: "Laura Méndez",
      firmanteCargo: "Responsable de mantenimiento",
      comentario:
        ${JSON.stringify(resultado)} === "sin_firma"
          ? "Cliente ausente en el sitio al momento del cierre de intervención"
          : ${JSON.stringify(resultado)} === "no_conforme"
            ? "Se detectó ruido anómalo en bomba secundaria; requiere nueva visita"
            : "Servicio verificado en sitio",
    };
    const val = validarConformidadFormulario({ ...datos, tieneFirma: true });
    assert.equal(val.valido, true);
    const payload = construirConformidadRequest(datos, firmaPng.base64);

    if (${JSON.stringify(resultado)} === "sin_firma") {
      assert.equal("firma_base64" in payload, false, "sin_firma nunca envía firma_base64");
    } else if (${JSON.stringify(resultado)} !== "no_conforme") {
      assert.equal(typeof payload.firma_base64, "string");
    }

    const registrada = await postConformidad(ejecucionId, payload);
    assert.equal(registrada.resultado, ${JSON.stringify(resultado)});
    assert.equal(registrada.ejecucion_id, ejecucionId);
    assert.equal("firma_base64" in registrada, false);

    const rutaFirma = mock.obtenerRutaFirmaMock(registrada.id);
    if (${JSON.stringify(resultado)} === "sin_firma") {
      assert.equal(rutaFirma, null, "sin_firma no genera archivo de firma");
    } else {
      assert.ok(typeof rutaFirma === "string" && rutaFirma.endsWith(".png"));
    }

    // En los 4 casos la OT sigue en pendiente_conformidad (nunca finalizada/rechazada).
    const detalle = await fetchOtDetalle(OT_CARLOS);
    assert.equal(detalle.estado, "pendiente_conformidad");
    assert.equal(detalle.ultima_ejecucion.conformidad.id, registrada.id);
    assert.equal(detalle.ultima_ejecucion.conformidad.resultado, ${JSON.stringify(resultado)});
    assert.deepEqual(detalle.historial, historialBase);
    console.log(JSON.stringify({ resultado: registrada.resultado, estado: detalle.estado }));
  `;
}

test("5.1 los 4 resultados (conforme, conforme_con_observaciones, no_conforme, sin_firma) funcionan end-to-end", () => {
  for (const resultado of [
    "conforme",
    "conforme_con_observaciones",
    "no_conforme",
    "sin_firma",
  ]) {
    const salida = runInFreshProcess(scriptVarianteResultado(resultado));
    const resumen = JSON.parse(salida.split("\n").at(-1));
    assert.equal(resumen.resultado, resultado);
    assert.equal(resumen.estado, "pendiente_conformidad");
  }
});

// ---------------------------------------------------------------------------
// 5.2 Verificar que conformidad no cambia estado
// ---------------------------------------------------------------------------

test("5.2 registrar conformidad no cambia estado, historial, estado_actualizado_en ni listado (201, replay 200, 409 y campos inyectados)", () => {
  runInFreshProcess(`
    const llamadas = [];
    instalarTransporteHttp(CARLOS, llamadas);
    const { completada } = await llevarCarlosAPendienteConformidad(llamadas);
    const ejecucionId = completada.ultima_ejecucion.id;
    const historialBase = structuredClone(completada.historial);
    const estadoActualizadoBase = completada.estado_actualizado_en;
    const cerradaEnBase = completada.ultima_ejecucion.cerrada_en;

    function verificarIntacta(etiqueta) {
      const porMock = fotoEnDetalle(OT_CARLOS);
      assert.equal(porMock.estado, "pendiente_conformidad", etiqueta + " (obtenerOtMock.estado)");
      assert.deepEqual(porMock.historial, historialBase, etiqueta + " (historial)");
      assert.equal(porMock.estado_actualizado_en, estadoActualizadoBase, etiqueta + " (estado_actualizado_en)");
      assert.equal(porMock.ultima_ejecucion.cerrada_en, cerradaEnBase, etiqueta + " (cerrada_en)");
      assert.ok(porMock.ultima_ejecucion.conformidad, etiqueta + " (conformidad presente)");

      const lista = mock.listarMisOtsMock(CARLOS.id, { estado: "pendiente_conformidad" });
      assert.equal(lista.ok, true);
      const enLista = lista.data.items.find((o) => o.id === OT_CARLOS);
      assert.ok(enLista, etiqueta + " (presente en /me/ots con filtro pendiente_conformidad)");
      assert.equal(enLista.estado, "pendiente_conformidad", etiqueta + " (/me/ots estado)");
    }

    const firmaPng = await generarPngFirma(canvasConFirma());
    const payload = construirConformidadRequest(
      {
        resultado: "conforme",
        firmanteNombre: "Lucía Pardo",
        firmanteCargo: "Jefa de operaciones",
        comentario: "Todo conforme",
      },
      firmaPng.base64
    );

    const key = generateIdempotencyKey();
    const creada = await postConformidad(ejecucionId, payload, { idempotencyKey: key });
    verificarIntacta("tras POST 201");

    // Replay con la misma Idempotency-Key y el mismo payload: no duplica ni transiciona.
    const replay = await postConformidad(ejecucionId, payload, { idempotencyKey: key });
    assert.equal(replay.id, creada.id);
    verificarIntacta("tras replay 200");

    // Segundo POST con key nueva: 409 conformidad_ya_registrada sin tocar estado/historial.
    await assert.rejects(
      postConformidad(
        ejecucionId,
        { resultado: "sin_firma", comentario: "Intento de cambiar resultado" },
        { idempotencyKey: generateIdempotencyKey() }
      ),
      (err) =>
        err instanceof ApiConflictError &&
        err.status === 409 &&
        err.codigo === "conformidad_ya_registrada" &&
        err.estadoActual === "pendiente_conformidad"
    );
    verificarIntacta("tras 409 conformidad_ya_registrada");

    // Inyección de campos ajenos a ConformidadRequest en el JSON crudo del POST:
    // ni estado, ni evento, ni historial ni firma_url pueden ser forzados por el cliente.
    const resInyectado = await fetch("/api/v1/ejecuciones/" + ejecucionId + "/conformidad", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": generateIdempotencyKey(),
      },
      body: JSON.stringify({
        ...payload,
        estado: "finalizada",
        estado_actual: "finalizada",
        evento: "finalizar",
        transicion: "finalizar",
        historial: [],
        firma_url: "https://evil.example/firma.png",
        firma_storage_path: "evil/path.png",
      }),
    });
    // Ya existe conformidad para esta ejecución: responde 409 y tampoco toca estado.
    assert.equal(resInyectado.status, 409);
    verificarIntacta("tras POST crudo con campos inyectados sobre ejecución ya conformada");
  `);
});

test("5.2 campos inyectados en un POST de conformidad exitoso (201) se ignoran: la OT sigue en pendiente_conformidad", () => {
  runInFreshProcess(`
    const llamadas = [];
    instalarTransporteHttp(CARLOS, llamadas);
    const { completada } = await llevarCarlosAPendienteConformidad(llamadas);
    const ejecucionId = completada.ultima_ejecucion.id;
    const historialBase = structuredClone(completada.historial);

    // POST crudo con resultado válido pero con estado/evento/firma_url inyectados (201).
    const res = await fetch("/api/v1/ejecuciones/" + ejecucionId + "/conformidad", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": generateIdempotencyKey(),
      },
      body: JSON.stringify({
        resultado: "conforme",
        firmante_nombre: "Cliente Prueba",
        firma_base64: PNG_1X1_BASE64,
        estado: "finalizada",
        estado_actual: "finalizada",
        evento: "finalizar",
        historial: [],
        conformidad_estado: "finalizada",
        firma_url: "https://inyectado.example/firma.png",
      }),
    });
    assert.equal(res.status, 201);
    const creada = await res.json();
    assert.equal(creada.resultado, "conforme");
    assert.equal(creada.firma_url, null, "firma_url se resuelve en servidor, nunca del body");
    assert.equal("estado" in creada, false);

    const detalle = fotoEnDetalle(OT_CARLOS);
    assert.equal(detalle.estado, "pendiente_conformidad");
    assert.deepEqual(detalle.historial, historialBase);
    assert.equal(detalle.estado_actualizado_en, completada.estado_actualizado_en);
    assert.equal(detalle.ultima_ejecucion.conformidad.id, creada.id);
    assert.equal(JSON.stringify(detalle).includes("inyectado.example"), false);
  `);
});

test("5.2 conformidad antes de completar_trabajo es rechazada (409 estado_conflicto) y no modifica en_ejecucion", () => {
  runInFreshProcess(`
    const llamadas = [];
    instalarTransporteHttp(ANDREA, llamadas);
    const antes = await fetchOtDetalle(OT_ANDREA);
    assert.equal(antes.estado, "en_ejecucion");
    const ejecucionId = antes.ultima_ejecucion.id;

    for (const extra of [{}, { estado: "pendiente_conformidad", evento: "completar_trabajo" }]) {
      await assert.rejects(
        postConformidad(ejecucionId, {
          resultado: "sin_firma",
          comentario: "Intento temprano antes de completar",
          ...extra,
        }),
        (err) =>
          err instanceof ApiConflictError &&
          err.status === 409 &&
          err.codigo === "estado_conflicto" &&
          err.estadoActual === "en_ejecucion"
      );
    }

    const despues = await fetchOtDetalle(OT_ANDREA);
    assert.equal(despues.estado, "en_ejecucion");
    assert.equal(despues.ultima_ejecucion.cerrada_en, null);
    assert.equal(despues.ultima_ejecucion.conformidad, null);
    assert.deepEqual(despues.historial, antes.historial);
    assert.equal(despues.estado_actualizado_en, antes.estado_actualizado_en);
  `);
});

test("5.2 tras conformidad el técnico NO puede ejecutar eventos de gestión/cierre (403 no_autorizado) y el historial sigue append-only", () => {
  runInFreshProcess(`
    const llamadas = [];
    instalarTransporteHttp(CARLOS, llamadas);
    const { completada } = await llevarCarlosAPendienteConformidad(llamadas);
    const ejecucionId = completada.ultima_ejecucion.id;

    const registrada = await postConformidad(ejecucionId, {
      resultado: "sin_firma",
      comentario: "Cliente ausente, se deja constancia",
    });
    assert.equal(registrada.resultado, "sin_firma");

    const postConformidadSnap = await fetchOtDetalle(OT_CARLOS);
    assert.equal(postConformidadSnap.estado, "pendiente_conformidad");
    assert.ok(postConformidadSnap.ultima_ejecucion.conformidad);

    // Todos los eventos de gestión del contrato son rechazados para el técnico dueño.
    assert.ok(TRANSICIONES_GESTION.length >= 3);
    for (const evento of TRANSICIONES_GESTION) {
      await assert.rejects(
        postTransicionOt(OT_CARLOS, {
          evento,
          estado_esperado: "pendiente_conformidad",
          motivo: "Intento desde cliente técnico",
        }),
        (err) =>
          err instanceof ApiHttpError &&
          !(err instanceof ApiConflictError) &&
          err.status === 403 &&
          err.codigo === "no_autorizado",
        "Evento " + evento + " debió dar 403"
      );

      const despues = fotoEnDetalle(OT_CARLOS);
      assert.equal(despues.estado, "pendiente_conformidad", "tras intento " + evento);
      assert.deepEqual(despues.historial, postConformidadSnap.historial);
      assert.equal(despues.estado_actualizado_en, postConformidadSnap.estado_actualizado_en);
    }

    // El historial no tiene evento de conformidad ni cierre: sigue siendo append-only de transiciones.
    assert.equal(postConformidadSnap.historial.length, completada.historial.length);
    assert.equal(postConformidadSnap.historial.at(-1).evento, "completar_trabajo");
  `);
});

test("5.2 estático: UI y servidor de conformidad no invocan transiciones ni mutan estado/historial de la OT", () => {
  const panel = leerFuente("../app/tecnico/ots/[id]/_components/conformidad-panel.tsx");
  assert.match(panel, /postConformidad\(/);
  assert.match(panel, /fetchOtDetalle\(/);
  assert.doesNotMatch(panel, /postTransicionOt\s*\(/);
  assert.doesNotMatch(panel, /\b(finalizar|cierre_sin_firma|rechazo_conformidad)\b/);
  assert.match(panel, /estadoDespues === confirmacionRegistro\.estadoPrevio/);

  const screen = leerFuente("../app/tecnico/ots/[id]/_components/ot-detalle-screen.tsx");
  assert.match(screen, /detalle\.estado === "pendiente_conformidad"/);
  assert.match(screen, /evento === "completar_trabajo" && !puertasCompletarOk/);
  assert.match(screen, /disabled=\{enviando !== null \|\| bloqueadoPorPuertas\}/);

  const mockSrc = leerFuente("../lib/api/ots-tecnico-mock.ts");
  const inicioMock = mockSrc.indexOf("export function registrarConformidadMock(");
  assert.ok(inicioMock > 0);
  const cuerpoMock = mockSrc.slice(inicioMock);
  assert.match(cuerpoMock, /conformidadPorEjecucion\.set\(/);
  assert.doesNotMatch(cuerpoMock, /estadoOverrides\.set/);
  assert.doesNotMatch(cuerpoMock, /historialAgregado\.set/);
  assert.doesNotMatch(cuerpoMock, /ejecucionCerradaOverrides\.set/);

  const clientSrc = leerFuente("../lib/api/ots-tecnico-client.ts");
  const inicioPostConf = clientSrc.indexOf("export async function postConformidad(");
  assert.ok(inicioPostConf > 0);
  const cuerpoPostConf = clientSrc.slice(inicioPostConf);
  assert.match(cuerpoPostConf, /\/conformidad/);
  assert.doesNotMatch(cuerpoPostConf, /\/transiciones/);
});

