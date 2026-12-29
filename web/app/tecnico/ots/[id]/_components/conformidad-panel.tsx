"use client";

import Image from "next/image";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  CONFORMIDAD_RESULTADOS,
  type Conformidad,
  type ConformidadResultado,
  type Ejecucion,
  type OTDetalle,
  type OtEstado,
} from "@/lib/api/openapi-types";
import {
  ApiConflictError,
  ApiHttpError,
  fetchOtDetalle,
  generateIdempotencyKey,
  postConformidad,
} from "@/lib/api/ots-tecnico-client";
import {
  CONFORMIDAD_RESULTADO_AYUDA,
  CONFORMIDAD_RESULTADO_LABELS,
  construirConformidadRequest,
  requiereComentarioConformidad,
  requiereFirmaConformidad,
  validarConformidadFormulario,
  type ErroresConformidadFormulario,
} from "@/lib/conformidad-reglas";
import { generarPngFirma } from "@/lib/firma-png";
import { ESTADO_LABELS, estadoBadgeClass, formatFechaHora } from "@/lib/ots-ui";

type Props = {
  otId: string;
  otCodigo: string;
  estadoOt: OtEstado;
  ejecucion: Ejecucion | null;
  clienteNombre: string;
  puedeRegistrar: boolean;
  bloqueado?: boolean;
  onDetalleActualizado?: (detalle: OTDetalle) => void;
};

type Punto = { x: number; y: number };

type ErrorEnvio = {
  mensaje: string;
  conflicto: boolean;
  estadoActual: string | null;
};

type ConfirmacionRegistro = {
  conformidad: Conformidad;
  estadoPrevio: OtEstado;
  estadoDespues: OtEstado | null;
  verificadoEnServidor: boolean;
};

const ALTO_CANVAS_CSS = 180;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export function ConformidadPanel({
  otId,
  otCodigo,
  estadoOt,
  ejecucion,
  clienteNombre,
  puedeRegistrar,
  bloqueado = false,
  onDetalleActualizado,
}: Props) {
  const baseId = useId();
  const [resultado, setResultado] = useState<ConformidadResultado>("conforme");
  const [firmanteNombre, setFirmanteNombre] = useState("");
  const [firmanteCargo, setFirmanteCargo] = useState("");
  const [comentario, setComentario] = useState("");
  const [tieneFirma, setTieneFirma] = useState(false);
  const [pngPreviewUrl, setPngPreviewUrl] = useState<string | null>(null);
  const [pngBytes, setPngBytes] = useState(0);
  const [mostrarErrores, setMostrarErrores] = useState(false);
  const [confirmandoEnvio, setConfirmandoEnvio] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState<ErrorEnvio | null>(null);
  const [confirmacionRegistro, setConfirmacionRegistro] =
    useState<ConfirmacionRegistro | null>(null);
  const [refrescando, setRefrescando] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const contenedorCanvasRef = useRef<HTMLDivElement | null>(null);
  const trazosRef = useRef<Punto[][]>([]);
  const trazoActualRef = useRef<Punto[] | null>(null);
  const dibujandoRef = useRef(false);
  const versionPngRef = useRef(0);
  const idempotencyRef = useRef<string | null>(null);
  const confirmacionRef = useRef<HTMLDivElement | null>(null);
  const enfocarConfirmacionRef = useRef(false);

  const esSinFirma = resultado === "sin_firma";
  const requiereFirma = requiereFirmaConformidad(resultado);
  const requiereComentario = requiereComentarioConformidad(resultado);
  const firmaCanvasVisible = tieneFirma && !esSinFirma;

  const redibujarCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.scale(dpr, dpr);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#0F172A";
    ctx.fillStyle = "#0F172A";
    ctx.lineWidth = 2.2;

    for (const trazo of trazosRef.current) {
      if (trazo.length === 0) continue;
      if (trazo.length === 1) {
        ctx.beginPath();
        ctx.arc(trazo[0].x, trazo[0].y, ctx.lineWidth / 2, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      ctx.beginPath();
      ctx.moveTo(trazo[0].x, trazo[0].y);
      for (let i = 1; i < trazo.length - 1; i += 1) {
        const xc = (trazo[i].x + trazo[i + 1].x) / 2;
        const yc = (trazo[i].y + trazo[i + 1].y) / 2;
        ctx.quadraticCurveTo(trazo[i].x, trazo[i].y, xc, yc);
      }
      const ultimo = trazo[trazo.length - 1];
      ctx.lineTo(ultimo.x, ultimo.y);
      ctx.stroke();
    }
    ctx.restore();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const contenedor = contenedorCanvasRef.current;
    if (!canvas || !contenedor) return;

    function ajustarTamano() {
      if (!canvas || !contenedor) return;
      const rect = contenedor.getBoundingClientRect();
      const anchoCss = Math.max(240, Math.floor(rect.width));
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(anchoCss * dpr);
      canvas.height = Math.round(ALTO_CANVAS_CSS * dpr);
      canvas.style.height = `${ALTO_CANVAS_CSS}px`;
      redibujarCanvas();
    }

    ajustarTamano();
    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(ajustarTamano);
      observer.observe(contenedor);
      return () => observer.disconnect();
    }
    window.addEventListener("resize", ajustarTamano);
    return () => window.removeEventListener("resize", ajustarTamano);
  }, [redibujarCanvas]);

  useEffect(() => {
    if (!pngPreviewUrl) return;
    return () => {
      URL.revokeObjectURL(pngPreviewUrl);
    };
  }, [pngPreviewUrl]);

  useEffect(() => {
    if (confirmandoEnvio && enfocarConfirmacionRef.current) {
      enfocarConfirmacionRef.current = false;
      confirmacionRef.current?.scrollIntoView({ block: "nearest" });
      confirmacionRef.current?.focus();
    }
  }, [confirmandoEnvio]);

  const generarPngActual = useCallback(async (): Promise<{
    blob: Blob;
    base64: string;
  } | null> => {
    const canvas = canvasRef.current;
    if (!canvas || trazosRef.current.length === 0) return null;
    const version = ++versionPngRef.current;
    try {
      const generado = await generarPngFirma(canvas);
      if (version !== versionPngRef.current) {
        return { blob: generado.blob, base64: generado.base64 };
      }
      // El PNG vive en memoria del navegador (Blob + object URL local).
      setPngPreviewUrl(URL.createObjectURL(generado.blob));
      setPngBytes(generado.bytes);
      return { blob: generado.blob, base64: generado.base64 };
    } catch {
      return null;
    }
  }, []);

  function puntoDeEvento(e: ReactPointerEvent<HTMLCanvasElement>): Punto {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function onPointerDown(e: ReactPointerEvent<HTMLCanvasElement>) {
    if (esSinFirma || enviando || bloqueado) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    dibujandoRef.current = true;
    const trazo = [puntoDeEvento(e)];
    trazoActualRef.current = trazo;
    trazosRef.current = [...trazosRef.current, trazo];
    redibujarCanvas();
  }

  function onPointerMove(e: ReactPointerEvent<HTMLCanvasElement>) {
    if (!dibujandoRef.current || !trazoActualRef.current) return;
    e.preventDefault();
    trazoActualRef.current.push(puntoDeEvento(e));
    redibujarCanvas();
  }

  function finalizarTrazo(e: ReactPointerEvent<HTMLCanvasElement>) {
    if (!dibujandoRef.current) return;
    dibujandoRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const trazo = trazoActualRef.current;
    trazoActualRef.current = null;
    if (trazo && trazo.length > 0) {
      setTieneFirma(true);
      void generarPngActual();
    }
  }

  function limpiarFirma() {
    if (enviando) return;
    trazosRef.current = [];
    trazoActualRef.current = null;
    dibujandoRef.current = false;
    versionPngRef.current += 1;
    setTieneFirma(false);
    setPngPreviewUrl(null);
    setPngBytes(0);
    redibujarCanvas();
  }

  function onCambiarResultado(nuevo: ConformidadResultado) {
    setResultado(nuevo);
    setConfirmandoEnvio(false);
    setErrorEnvio(null);
  }

  function solicitarRegistro() {
    if (enviando || bloqueado || !ejecucion) return;
    const validacion = validarConformidadFormulario({
      resultado,
      firmanteNombre,
      firmanteCargo,
      comentario,
      tieneFirma: firmaCanvasVisible,
    });
    setMostrarErrores(true);
    setErrorEnvio(null);
    if (!validacion.valido) {
      setConfirmandoEnvio(false);
      return;
    }
    enfocarConfirmacionRef.current = true;
    setConfirmandoEnvio(true);
  }

  async function refrescarDesdeApi(): Promise<OTDetalle | null> {
    setRefrescando(true);
    try {
      const actualizado = await fetchOtDetalle(otId);
      onDetalleActualizado?.(actualizado);
      setErrorEnvio(null);
      return actualizado;
    } catch {
      return null;
    } finally {
      setRefrescando(false);
    }
  }

  async function confirmarYEnviar() {
    if (!ejecucion || enviando || bloqueado || !puedeRegistrar) return;

    const datosFormulario = {
      resultado,
      firmanteNombre,
      firmanteCargo,
      comentario,
    };
    const validacion = validarConformidadFormulario({
      ...datosFormulario,
      tieneFirma: firmaCanvasVisible,
    });
    if (!validacion.valido) {
      setMostrarErrores(true);
      setConfirmandoEnvio(false);
      return;
    }

    setEnviando(true);
    setErrorEnvio(null);
    try {
      let firmaBase64: string | null = null;
      // Para sin_firma jamás se adjunta firma_base64; para otros resultados,
      // solo si el técnico dibujó en canvas. El PNG queda en memoria (Blob).
      const incluyeFirma = resultado !== "sin_firma" && tieneFirma;
      if (incluyeFirma) {
        const generado = await generarPngActual();
        if (!generado) {
          setErrorEnvio({
            mensaje:
              "No se pudo generar el PNG de la firma desde el canvas. Limpiá y firmá nuevamente.",
            conflicto: false,
            estadoActual: null,
          });
          setConfirmandoEnvio(false);
          return;
        }
        firmaBase64 = generado.base64;
      }

      const payload = construirConformidadRequest(datosFormulario, firmaBase64);
      if (!idempotencyRef.current) idempotencyRef.current = generateIdempotencyKey();

      const estadoPrevio = estadoOt;
      const registrada = await postConformidad(ejecucion.id, payload, {
        idempotencyKey: idempotencyRef.current,
      });
      idempotencyRef.current = null;
      setConfirmandoEnvio(false);

      // Verificación explícita en servidor: registrar conformidad NO cambia estado_actual.
      let estadoDespues: OtEstado | null = null;
      let verificadoEnServidor = false;
      let conformidadFinal = registrada;
      try {
        const detalleRefrescado = await fetchOtDetalle(otId);
        estadoDespues = detalleRefrescado.estado;
        verificadoEnServidor = true;
        conformidadFinal =
          detalleRefrescado.ultima_ejecucion?.conformidad ?? registrada;
        onDetalleActualizado?.(detalleRefrescado);
      } catch {
        // El POST ya devolvió la conformidad registrada; se informa sin inventar verificación.
      }

      setConfirmacionRegistro({
        conformidad: conformidadFinal,
        estadoPrevio,
        estadoDespues,
        verificadoEnServidor,
      });
    } catch (e) {
      setConfirmandoEnvio(false);
      if (e instanceof ApiConflictError) {
        idempotencyRef.current = null;
        setErrorEnvio({
          mensaje:
            e.message ||
            "Ya existe una conformidad registrada o la OT ya no está en pendiente_conformidad.",
          conflicto: true,
          estadoActual: e.estadoActual ?? null,
        });
      } else if (e instanceof ApiHttpError) {
        setErrorEnvio({
          mensaje:
            e.status === 401
              ? "Tu sesión expiró. Volvé a iniciar sesión."
              : e.message || "No se pudo registrar la conformidad.",
          conflicto: false,
          estadoActual: e.estadoActual ?? null,
        });
      } else {
        // Conserva idempotencyRef para reintentar sin duplicar el registro.
        setErrorEnvio({
          mensaje:
            "Error de conexión. Revisá tu conexión y reintentá: se reutilizará la misma clave de idempotencia.",
          conflicto: false,
          estadoActual: null,
        });
      }
    } finally {
      setEnviando(false);
    }
  }

  const conformidadExistente =
    confirmacionRegistro?.conformidad ?? ejecucion?.conformidad ?? null;

  const datosValidacion = {
    resultado,
    firmanteNombre,
    firmanteCargo,
    comentario,
    tieneFirma: firmaCanvasVisible,
  };
  const validacion = validarConformidadFormulario(datosValidacion);
  const erroresVisibles: ErroresConformidadFormulario = mostrarErrores
    ? validacion.errores
    : {};

  const tituloId = `${baseId}-titulo`;
  const ayudaGeneralId = `${baseId}-ayuda`;

  return (
    <section
      aria-labelledby={tituloId}
      className="space-y-4 rounded-xl border border-ff-border bg-ff-surface p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id={tituloId}
          className="font-ff-data text-[11px] uppercase tracking-widest text-ff-text-muted"
        >
          Conformidad del cliente
        </h2>
        <span
          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${estadoBadgeClass(estadoOt)}`}
        >
          {ESTADO_LABELS[estadoOt]}
        </span>
      </div>

      <div className="space-y-1 rounded-lg border border-ff-border bg-ff-bg p-3 text-xs">
        <p className="font-semibold text-ff-text">
          Resumen OT {otCodigo} · {clienteNombre}
        </p>
        <p className="text-ff-text-muted">
          {ejecucion
            ? `Ejecución #${ejecucion.numero_ejecucion} · ${ejecucion.cerrada_en ? `cerrada ${formatFechaHora(ejecucion.cerrada_en)}` : "abierta"}`
            : "Sin ejecución asociada"}
        </p>
        <p className="font-medium text-ff-text">
          Registrar conformidad guarda un dato de la ejecución y{" "}
          <strong>no cambia el estado de la OT</strong>: permanece en «Pendiente
          conformidad» hasta que el administrador decida el cierre o rechazo.
        </p>
      </div>

      {confirmacionRegistro ? (
        <div
          role="status"
          aria-live="polite"
          className="space-y-1.5 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] p-3 text-xs text-[#166534]"
        >
          <p className="font-semibold">Conformidad registrada correctamente</p>
          {confirmacionRegistro.verificadoEnServidor &&
          confirmacionRegistro.estadoDespues === confirmacionRegistro.estadoPrevio ? (
            <p>
              Verificado contra la API: <code className="font-ff-data">estado_actual</code>{" "}
              sigue en <code className="font-ff-data">pendiente_conformidad</code> («
              {ESTADO_LABELS[confirmacionRegistro.estadoDespues ?? confirmacionRegistro.estadoPrevio]}
              »). La conformidad no finalizó la OT.
            </p>
          ) : confirmacionRegistro.verificadoEnServidor ? (
            <p className="font-medium text-[#92400E]">
              Atención: tras el registro el estado actual informado por la API es «
              {confirmacionRegistro.estadoDespues
                ? ESTADO_LABELS[confirmacionRegistro.estadoDespues]
                : "desconocido"}
              ». Revisá el detalle de la OT.
            </p>
          ) : (
            <p>
              El servidor confirmó el registro. La conformidad no ejecuta
              transiciones de estado; la decisión de cierre pertenece al admin.
            </p>
          )}
        </div>
      ) : null}

      {conformidadExistente ? (
        <div className="space-y-3 rounded-lg border border-ff-border bg-ff-bg p-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold text-ff-text">Conformidad registrada</p>
            <span className="rounded-full bg-ff-primary-soft px-2 py-0.5 text-[11px] font-semibold text-ff-primary">
              {CONFORMIDAD_RESULTADO_LABELS[conformidadExistente.resultado]}
            </span>
          </div>
          <dl className="grid gap-2 sm:grid-cols-2">
            <div>
              <dt className="text-ff-text-muted">Firmante (nombre)</dt>
              <dd className="font-medium text-ff-text">
                {conformidadExistente.firmante_nombre || "—"}
              </dd>
            </div>
            <div>
              <dt className="text-ff-text-muted">Cargo</dt>
              <dd className="font-medium text-ff-text">
                {conformidadExistente.firmante_cargo || "—"}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-ff-text-muted">Comentario</dt>
              <dd className="font-medium text-ff-text">
                {conformidadExistente.comentario || "Sin comentario"}
              </dd>
            </div>
            <div>
              <dt className="text-ff-text-muted">Registrada</dt>
              <dd className="font-ff-data text-ff-text">
                {formatFechaHora(conformidadExistente.registrada_en)}
              </dd>
            </div>
            <div>
              <dt className="text-ff-text-muted">Ejecución</dt>
              <dd className="font-ff-data break-all text-ff-text">
                {conformidadExistente.ejecucion_id}
              </dd>
            </div>
          </dl>

          {pngPreviewUrl && conformidadExistente.resultado !== "sin_firma" ? (
            <div className="space-y-1">
              <p className="text-ff-text-muted">
                Firma PNG (conservada en memoria de este navegador, {formatBytes(pngBytes)}):
              </p>
              <div className="relative h-20 w-48 overflow-hidden rounded-md border border-ff-border bg-white">
                <Image
                  src={pngPreviewUrl}
                  alt="Firma PNG registrada en memoria local"
                  fill
                  unoptimized
                  sizes="192px"
                  className="object-contain"
                />
              </div>
            </div>
          ) : (
            <p className="text-ff-text-muted">
              {conformidadExistente.resultado === "sin_firma"
                ? "Registrada como «Sin firma» (sin archivo de firma)."
                : "La firma PNG no se guarda como base64 en la base de datos; en esta demo la vista previa local solo permanece en la sesión del navegador que la capturó."}
            </p>
          )}

          <p className="border-t border-ff-border pt-2 text-ff-text-muted">
            El cierre o rechazo lo realiza únicamente el administrador desde el
            panel de gestión. No hay acciones de finalización disponibles para el
            técnico desde este panel.
          </p>
        </div>
      ) : !puedeRegistrar ? (
        <p className="rounded-lg border border-ff-border bg-ff-bg p-3 text-xs text-ff-text-muted">
          Solo el técnico dueño asignado puede registrar la conformidad de esta
          ejecución.
        </p>
      ) : (
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            solicitarRegistro();
          }}
          className="space-y-4"
        >
          <fieldset className="space-y-2">
            <legend className="text-xs font-semibold text-ff-text">
              Resultado * <span className="font-normal text-ff-text-muted">(obligatorio)</span>
            </legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {CONFORMIDAD_RESULTADOS.map((opcion) => {
                const seleccionado = resultado === opcion;
                return (
                  <label
                    key={opcion}
                    className={`flex cursor-pointer items-start gap-2 rounded-lg border p-3 text-xs ${
                      seleccionado
                        ? "border-ff-primary bg-ff-primary-soft text-ff-primary"
                        : "border-ff-border bg-white text-ff-text"
                    }`}
                  >
                    <input
                      type="radio"
                      name={`${baseId}-resultado`}
                      value={opcion}
                      checked={seleccionado}
                      onChange={() => onCambiarResultado(opcion)}
                      className="mt-0.5 accent-ff-primary"
                    />
                    <span className="space-y-0.5">
                      <span className="block font-semibold">
                        {CONFORMIDAD_RESULTADO_LABELS[opcion]}
                      </span>
                      <span className="block text-[11px] text-ff-text-muted">
                        {CONFORMIDAD_RESULTADO_AYUDA[opcion]}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-ff-text">Nombre del firmante</span>
              <input
                type="text"
                value={firmanteNombre}
                disabled={enviando || confirmandoEnvio}
                onChange={(e) => setFirmanteNombre(e.target.value)}
                placeholder="Ej.: Lucía Pardo"
                className="h-10 w-full rounded-lg border border-ff-border bg-white px-3 text-sm text-ff-text disabled:bg-ff-surface-muted"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-ff-text">Cargo del firmante</span>
              <input
                type="text"
                value={firmanteCargo}
                disabled={enviando || confirmandoEnvio}
                onChange={(e) => setFirmanteCargo(e.target.value)}
                placeholder="Ej.: Jefa de operaciones"
                className="h-10 w-full rounded-lg border border-ff-border bg-white px-3 text-sm text-ff-text disabled:bg-ff-surface-muted"
              />
            </label>
          </div>

          <div className="space-y-1">
            <label htmlFor={`${baseId}-comentario`} className="block text-xs font-medium text-ff-text">
              Comentario {requiereComentario ? "* (motivo obligatorio)" : "(opcional)"}
            </label>
            <textarea
              id={`${baseId}-comentario`}
              rows={3}
              required={requiereComentario}
              aria-required={requiereComentario || undefined}
              aria-invalid={erroresVisibles.comentario ? true : undefined}
              aria-describedby={
                erroresVisibles.comentario ? `${baseId}-comentario-error` : ayudaGeneralId
              }
              value={comentario}
              disabled={enviando || confirmandoEnvio}
              onChange={(e) => setComentario(e.target.value)}
              placeholder={
                esSinFirma || resultado === "no_conforme"
                  ? "Explicá el motivo (cliente ausente, negativa, falla pendiente...)"
                  : "Comentario u observaciones del cliente..."
              }
              className={`w-full rounded-lg border bg-white px-3 py-2 text-sm text-ff-text disabled:bg-ff-surface-muted ${
                erroresVisibles.comentario ? "border-ff-error" : "border-ff-border"
              }`}
            />
            {erroresVisibles.comentario ? (
              <p id={`${baseId}-comentario-error`} role="alert" className="text-xs font-medium text-ff-error">
                {erroresVisibles.comentario}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-ff-text">
                Firma en canvas {requiereFirma ? "* (obligatoria)" : "(opcional para este resultado)"}
              </p>
              <div className="flex items-center gap-2">
                {firmaCanvasVisible ? (
                  <span className="text-[11px] text-ff-text-muted">
                    PNG en memoria: {formatBytes(pngBytes)}
                  </span>
                ) : null}
                <button
                  type="button"
                  onClick={limpiarFirma}
                  disabled={enviando || !tieneFirma || esSinFirma}
                  className="inline-flex h-8 items-center rounded-lg border border-ff-border bg-white px-3 text-xs font-semibold text-ff-text hover:bg-ff-surface-muted disabled:opacity-50"
                >
                  Limpiar
                </button>
              </div>
            </div>

            <div
              ref={contenedorCanvasRef}
              className={`relative w-full overflow-hidden rounded-lg border bg-white ${
                erroresVisibles.firma ? "border-ff-error" : "border-ff-border"
              } ${esSinFirma ? "opacity-40" : ""}`}
            >
              <canvas
                ref={canvasRef}
                width={600}
                height={ALTO_CANVAS_CSS}
                aria-label="Lienzo para firma del cliente"
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={finalizarTrazo}
                onPointerCancel={finalizarTrazo}
                onContextMenu={(e) => e.preventDefault()}
                className={`block w-full touch-none select-none ${esSinFirma || enviando || bloqueado ? "pointer-events-none" : ""}`}
                style={{ height: ALTO_CANVAS_CSS }}
              />
              {!tieneFirma && !esSinFirma ? (
                <p className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-ff-text-muted">
                  Firmá aquí con dedo, lápiz o mouse
                </p>
              ) : null}
            </div>

            {esSinFirma ? (
              <p className="text-xs text-ff-text-muted">
                Para «Sin firma» no se captura ni se envía <code className="font-ff-data">firma_base64</code>:
                el motivo en el comentario es obligatorio.
              </p>
            ) : (
              <p className="text-[11px] text-ff-text-muted">
                Se exporta un PNG real (<code className="font-ff-data">image/png</code>) con{" "}
                <code className="font-ff-data">canvas.toBlob</code> y se conserva como Blob en memoria
                local. El base64 se usa únicamente como transporte hacia la API; nunca se guarda en BD.
              </p>
            )}

            {pngPreviewUrl && firmaCanvasVisible ? (
              <div className="flex items-center gap-3 rounded-lg border border-ff-border bg-ff-bg p-2">
                <div className="relative h-14 w-32 shrink-0 overflow-hidden rounded border border-ff-border bg-white">
                  <Image
                    src={pngPreviewUrl}
                    alt="Vista previa del PNG de la firma en memoria"
                    fill
                    unoptimized
                    sizes="128px"
                    className="object-contain"
                  />
                </div>
                <p className="text-[11px] text-ff-text-muted">
                  Vista previa del PNG generado en memoria ({formatBytes(pngBytes)}).
                </p>
              </div>
            ) : null}

            {erroresVisibles.firma ? (
              <p role="alert" className="text-xs font-medium text-ff-error">
                {erroresVisibles.firma}
              </p>
            ) : null}
          </div>

          <p id={ayudaGeneralId} className="text-xs text-ff-text-muted">
            Requisitos según contrato: «Conforme» y «Conforme con observaciones» exigen
            firma PNG; «No conforme» y «Sin firma» exigen comentario/motivo.
          </p>

          {mostrarErrores && validacion.mensajes.length > 0 ? (
            <div
              role="alert"
              className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#991B1B]"
            >
              <p className="font-semibold">Revisá los datos antes de enviar:</p>
              <ul className="list-disc pl-4">
                {validacion.mensajes.map((mensaje) => (
                  <li key={mensaje}>{mensaje}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {errorEnvio ? (
            <div
              role="alert"
              className="space-y-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#991B1B]"
            >
              <p className="font-semibold">
                {errorEnvio.conflicto ? "Conflicto (409) al registrar conformidad" : "No se pudo registrar la conformidad"}
              </p>
              <p>{errorEnvio.mensaje}</p>
              {errorEnvio.estadoActual ? (
                <p>
                  Estado actual informado:{" "}
                  {errorEnvio.estadoActual}
                </p>
              ) : null}
              {errorEnvio.conflicto ? (
                <p>
                  Tus datos y la firma en canvas se conservaron. Refrescá el detalle
                  para ver el estado y la conformidad vigentes en el servidor.
                </p>
              ) : null}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void refrescarDesdeApi()}
                  disabled={refrescando}
                  className="inline-flex h-9 items-center rounded-lg bg-ff-primary px-3 font-semibold text-white disabled:opacity-60"
                >
                  {refrescando ? "Refrescando..." : "Refrescar detalle"}
                </button>
                {errorEnvio.conflicto ? (
                  <button
                    type="button"
                    onClick={() => {
                      setErrorEnvio(null);
                      setConfirmandoEnvio(false);
                    }}
                    className="inline-flex h-9 items-center rounded-lg border border-[#FECACA] bg-white px-3 font-semibold"
                  >
                    Volver al formulario
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}

          {confirmandoEnvio ? (
            <div
              ref={confirmacionRef}
              tabIndex={-1}
              className="space-y-2 rounded-lg border border-ff-primary bg-ff-primary-soft p-3 text-xs outline-none"
            >
              <p className="font-semibold text-ff-text">¿Confirmás registrar esta conformidad?</p>
              <ul className="space-y-0.5 text-ff-text">
                <li>
                  Resultado: <strong>{CONFORMIDAD_RESULTADO_LABELS[resultado]}</strong>
                </li>
                <li>
                  Firmante:{" "}
                  {firmanteNombre.trim()
                    ? `${firmanteNombre.trim()}${firmanteCargo.trim() ? ` (${firmanteCargo.trim()})` : ""}`
                    : "No informado"}
                </li>
                <li>
                  Firma:{" "}
                  {esSinFirma
                    ? "Sin firma (no se envía PNG)"
                    : firmaCanvasVisible
                      ? `PNG en memoria (${formatBytes(pngBytes)})`
                      : "Sin trazo de firma (opcional para este resultado)"}
                </li>
              </ul>
              <p className="text-ff-text-muted">
                Se enviará a <code className="font-ff-data">POST .../conformidad</code> con{" "}
                <code className="font-ff-data">Idempotency-Key</code>. La OT{" "}
                <strong>seguirá en «Pendiente conformidad»</strong>; esta acción no la finaliza.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  disabled={enviando || bloqueado}
                  onClick={() => void confirmarYEnviar()}
                  className="inline-flex h-10 items-center rounded-lg bg-ff-primary px-4 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60"
                >
                  {enviando ? "Registrando..." : "Confirmar y registrar"}
                </button>
                <button
                  type="button"
                  disabled={enviando}
                  onClick={() => setConfirmandoEnvio(false)}
                  className="inline-flex h-10 items-center rounded-lg border border-ff-border bg-white px-4 text-xs font-semibold text-ff-text disabled:opacity-60"
                >
                  Volver al formulario
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-1.5 border-t border-ff-border pt-3">
              <button
                type="submit"
                disabled={enviando || bloqueado || !ejecucion}
                className="inline-flex h-10 items-center rounded-lg bg-ff-primary px-4 text-sm font-semibold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Registrar conformidad
              </button>
              {!ejecucion ? (
                <p className="text-xs text-ff-error">
                  No hay una ejecución asociada en la OT; no se puede registrar conformidad.
                </p>
              ) : null}
            </div>
          )}
        </form>
      )}
    </section>
  );
}
