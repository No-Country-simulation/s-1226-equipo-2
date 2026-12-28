import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  MENSAJE_SIN_EJECUCION,
  mensajeErrorSubida,
  normalizarEjecucionId,
  normalizarMimeType,
  validarArchivoEvidencia,
} from "../lib/evidencias-imagen.ts";
import {
  ApiConflictError,
  ApiHttpError,
  subirEvidencia,
} from "../lib/api/ots-tecnico-client.ts";

const COMPONENTE_URL = new URL(
  "../app/tecnico/ots/[id]/_components/evidencias-fotos.tsx",
  import.meta.url
);

function leerComponente() {
  return readFileSync(COMPONENTE_URL, "utf8").replace(/\r\n/g, "\n");
}

test("validarArchivoEvidencia acepta imagenes y normaliza MIME", () => {
  assert.equal(
    validarArchivoEvidencia({ name: "foto.png", type: "image/png", size: 70 }).ok,
    true
  );
  assert.equal(
    validarArchivoEvidencia({ name: "foto.jpg", type: " IMAGE/JPEG ", size: 10 }).ok,
    true
  );
  assert.equal(normalizarMimeType(" Image/WEBP "), "image/webp");
  // Camaras/OS que no informan MIME: fallback por extension solo si MIME esta vacio.
  assert.equal(
    validarArchivoEvidencia({ name: "foto.HEIC", type: "", size: 2048 }).ok,
    true
  );
});

test("validarArchivoEvidencia distingue MIME no imagen de archivo vacio", () => {
  const noImagen = validarArchivoEvidencia({
    name: "nota.txt",
    type: "text/plain",
    size: 120,
  });
  assert.equal(noImagen.ok, false);
  assert.equal(noImagen.motivo, "tipo_no_imagen");
  assert.match(noImagen.mensaje, /no es una imagen/);
  assert.match(noImagen.mensaje, /text\/plain/);
  assert.doesNotMatch(noImagen.mensaje, /vacío \(0 bytes\)/);

  const vaciaPng = validarArchivoEvidencia({
    name: "vacia.png",
    type: "image/png",
    size: 0,
  });
  assert.equal(vaciaPng.ok, false);
  assert.equal(vaciaPng.motivo, "vacio");
  assert.match(vaciaPng.mensaje, /está vacío \(0 bytes\)/);
  assert.doesNotMatch(vaciaPng.mensaje, /no es una imagen/);

  const vaciaSinTipo = validarArchivoEvidencia({
    name: "vacia.txt",
    type: "text/plain",
    size: 0,
  });
  assert.equal(vaciaSinTipo.ok, false);
  assert.equal(vaciaSinTipo.motivo, "vacio");

  assert.equal(
    validarArchivoEvidencia({ name: "sin-extension", type: "", size: 50 }).ok,
    false
  );
});

test("normalizarEjecucionId rechaza nulos y strings en blanco", () => {
  assert.equal(normalizarEjecucionId(null), null);
  assert.equal(normalizarEjecucionId(undefined), null);
  assert.equal(normalizarEjecucionId(""), null);
  assert.equal(normalizarEjecucionId("   "), null);
  assert.equal(normalizarEjecucionId("  ejec-123  "), "ejec-123");
});

test("mensajeErrorSubida conserva errores HTTP/409 y distingue fallos de red", () => {
  assert.equal(
    mensajeErrorSubida(
      new ApiHttpError(400, { mensaje: "El archivo debe ser una imagen válida y no vacía." })
    ),
    "El archivo debe ser una imagen válida y no vacía."
  );
  assert.equal(
    mensajeErrorSubida(
      new ApiConflictError({
        codigo: "ejecucion_cerrada",
        mensaje: "La ejecución está cerrada y no admite nuevas evidencias.",
      })
    ),
    "La ejecución está cerrada y no admite nuevas evidencias."
  );
  assert.match(mensajeErrorSubida(new TypeError("Failed to fetch")), /conectar con el servidor/);
  assert.equal(
    mensajeErrorSubida(new TypeError("archivo es requerido y no puede estar vacío.")),
    "archivo es requerido y no puede estar vacío."
  );
  assert.equal(
    mensajeErrorSubida(new Error("Fallo de red simulado (demo)")),
    "Fallo de red simulado (demo)"
  );
  assert.ok(mensajeErrorSubida(null).length > 0);
});

test("subirEvidencia envia POST multipart con FormData al endpoint de la ejecucion", async () => {
  const fetchOriginal = globalThis.fetch;
  const llamadas = [];
  globalThis.fetch = async (input, init) => {
    llamadas.push({ input, init });
    return new Response(
      JSON.stringify({
        id: "ev-1",
        ejecucion_id: "ejec-123",
        storage_path: "mock/evidencias/ejec-123/ev-1.png",
        mime_type: "image/png",
        bytes: 4,
        capturada_en: "2026-12-28T12:00:00.000Z",
        subida_en: "2026-12-28T12:00:00.100Z",
      }),
      { status: 201, headers: { "Content-Type": "application/json" } }
    );
  };

  try {
    const archivo = new File([new Uint8Array([1, 2, 3, 4])], "foto.png", {
      type: "image/png",
    });
    const res = await subirEvidencia("ejec-123", archivo, {
      idempotencyKey: "idem-test-evidencia-1",
      capturadaEn: "2026-12-28T12:00:00.000Z",
    });
    assert.equal(res.id, "ev-1");
    assert.equal(llamadas.length, 1);
    assert.equal(llamadas[0].input, "/api/v1/ejecuciones/ejec-123/evidencias");
    assert.equal(llamadas[0].init.method, "POST");
    assert.ok(llamadas[0].init.body instanceof FormData);
    const enviado = llamadas[0].init.body.get("archivo");
    assert.ok(enviado && typeof enviado.arrayBuffer === "function");
    assert.equal(enviado.size, 4);
  } finally {
    globalThis.fetch = fetchOriginal;
  }
});

test("evidencias-fotos.tsx copia FileList a array antes de limpiar input.value", () => {
  const src = leerComponente();
  const inicio = src.indexOf("function onSeleccionarArchivos(");
  assert.ok(inicio > 0, "debe existir onSeleccionarArchivos");
  const fin = src.indexOf("\n  function onQuitarFoto(", inicio);
  const handler = src.slice(inicio, fin > 0 ? fin : undefined);

  const idxArray = handler.indexOf("Array.from(event.target.files ?? [])");
  const idxReset = handler.indexOf('event.target.value = "";');
  assert.ok(idxArray > 0, "debe copiar event.target.files con Array.from");
  assert.ok(idxReset > 0, "debe limpiar el input para permitir re-seleccion");
  assert.ok(
    idxArray < idxReset,
    "Array.from(event.target.files) debe ocurrir ANTES de event.target.value = '' (FileList vivo)"
  );
  assert.ok(
    handler.includes("if (archivosSeleccionados.length === 0) return;"),
    "debe cortar sin error solo si la seleccion real esta vacia"
  );
  assert.ok(handler.includes("validarArchivoEvidencia(file)"));
  assert.ok(handler.includes("setErrorSeleccion("));
  assert.ok(handler.includes("void ejecutarSubida(foto)"));
});

test("evidencias-fotos.tsx restaura mountedRef en setup y limpia recursos en cleanup", () => {
  const src = leerComponente();
  const inicioEffect = src.indexOf("useEffect(() => {");
  assert.ok(inicioEffect > 0);
  const finEffect = src.indexOf("}, []);", inicioEffect);
  assert.ok(finEffect > inicioEffect);
  const bloque = src.slice(inicioEffect, finEffect);

  const idxTrue = bloque.indexOf("mountedRef.current = true;");
  const idxReturnCleanup = bloque.indexOf("return () => {");
  const idxFalse = bloque.indexOf("mountedRef.current = false;");
  assert.ok(idxTrue > 0, "setup del efecto debe hacer mountedRef.current = true");
  assert.ok(idxReturnCleanup > idxTrue, "el cleanup viene despues del setup");
  assert.ok(idxFalse > idxReturnCleanup, "cleanup pone mountedRef en false");
  assert.ok(bloque.includes("controller.abort()"));
  assert.ok(bloque.includes("URL.revokeObjectURL(url)"));
  assert.ok(bloque.includes("archivos.clear()"), "cleanup limpia archivosRef para no filtrar File");
});

test("evidencias-fotos.tsx garantiza feedback visible, POST real y Reintentar", () => {
  const src = leerComponente();
  assert.ok(src.includes("subirEvidencia(ejecucionActual, file"));
  assert.ok(src.includes("signal: controller.signal"));
  assert.ok(src.includes("MENSAJE_SIN_EJECUCION"));
  assert.ok(src.includes("setErrorSeleccion(MENSAJE_SIN_EJECUCION)"));
  assert.ok(src.includes("mensajeErrorSubida(error)"));
  // El catch solo ignora abortos reales o desmontaje: no traga errores de red/servidor.
  assert.ok(src.includes("if (controller.signal.aborted || !mountedRef.current) return;"));
  assert.equal(MENSAJE_SIN_EJECUCION.includes("ejecucion.id"), true);

  // role="alert" tanto para el banner de seleccion como para errores por tarjeta.
  assert.match(src, /role="alert"[\s\S]*?\{errorSeleccion\}/);
  assert.match(src, /role="alert"[\s\S]*?\{foto\.errorMensaje/);
  assert.ok(src.includes("Reintentar"));
  assert.ok(src.includes("onClick={() => void ejecutarSubida(foto)}"));
});
