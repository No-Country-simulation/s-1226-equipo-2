"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import type { Evidencia } from "@/lib/api/openapi-types";
import {
  generateIdempotencyKey,
  subirEvidencia,
} from "@/lib/api/ots-tecnico-client";
import { COLOR_SYNC } from "@/lib/sync-ui";
import {
  MENSAJE_SIN_EJECUCION,
  mensajeErrorSubida,
  normalizarEjecucionId,
  normalizarMimeType,
  validarArchivoEvidencia,
} from "@/lib/evidencias-imagen";

type Props = {
  ejecucionId: string | null;
  evidenciasIniciales?: Evidencia[];
  requiereFoto?: boolean;
};

type EstadoFoto = "subiendo" | "registrada" | "error";

type FotoItem = {
  localId: string;
  nombreArchivo: string;
  bytes: number;
  mimeType: string;
  previewUrl: string | null;
  capturadaEn: string;
  estado: EstadoFoto;
  evidencia?: Evidencia;
  errorMensaje?: string;
  idempotencyKey: string;
  origen: "local" | "api";
};

const DELAY_CARGA_SIMULADO_MS = 650;

const ESTADO_VISUAL: Record<
  EstadoFoto,
  { etiqueta: string; fondo: string; texto: string; punto: string }
> = {
  subiendo: {
    etiqueta: "Subiendo...",
    fondo: COLOR_SYNC.sincronizando.fondo,
    texto: COLOR_SYNC.sincronizando.texto,
    punto: `${COLOR_SYNC.sincronizando.punto} animate-pulse`,
  },
  registrada: {
    etiqueta: "Registrada",
    fondo: COLOR_SYNC.sincronizado.fondo,
    texto: COLOR_SYNC.sincronizado.texto,
    punto: COLOR_SYNC.sincronizado.punto,
  },
  error: {
    etiqueta: "Error",
    fondo: COLOR_SYNC.error.fondo,
    texto: COLOR_SYNC.error.texto,
    punto: COLOR_SYNC.error.punto,
  },
};

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function nombreDesdePath(path: string): string {
  const partes = path.split("/");
  return partes[partes.length - 1] || "Evidencia";
}

function inicialDesdeApi(evidencias: Evidencia[]): FotoItem[] {
  return evidencias.map((ev) => ({
    localId: `api-${ev.id}`,
    nombreArchivo: nombreDesdePath(ev.storage_path),
    bytes: ev.bytes ?? 0,
    mimeType: ev.mime_type,
    previewUrl: ev.url_firmada ?? null,
    capturadaEn: ev.capturada_en ?? ev.subida_en,
    estado: "registrada",
    evidencia: ev,
    idempotencyKey: generateIdempotencyKey(),
    origen: "api",
  }));
}

function esperar(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function EvidenciasFotos({
  ejecucionId,
  evidenciasIniciales = [],
  requiereFoto = false,
}: Props) {
  const [fotos, setFotos] = useState<FotoItem[]>(() => inicialDesdeApi(evidenciasIniciales));
  const [errorSeleccion, setErrorSeleccion] = useState<string | null>(null);
  const [simularError, setSimularError] = useState(false);

  const simularErrorRef = useRef(simularError);
  const archivosRef = useRef<Map<string, File>>(new Map());
  const previewUrlsRef = useRef<Set<string>>(new Set());
  const controllersRef = useRef<Map<string, AbortController>>(new Map());
  const mountedRef = useRef(true);

  useEffect(() => {
    // StrictMode (dev) corre setup -> cleanup -> setup sobre los mismos refs:
    // hay que volver a activar mountedRef en cada setup.
    mountedRef.current = true;
    const urls = previewUrlsRef.current;
    const controllers = controllersRef.current;
    const archivos = archivosRef.current;
    return () => {
      mountedRef.current = false;
      for (const controller of controllers.values()) controller.abort();
      controllers.clear();
      for (const url of urls) {
        if (url.startsWith("blob:")) URL.revokeObjectURL(url);
      }
      urls.clear();
      archivos.clear();
    };
  }, []);

  function actualizarFoto(localId: string, cambios: Partial<FotoItem>) {
    setFotos((prev) =>
      prev.map((foto) => (foto.localId === localId ? { ...foto, ...cambios } : foto))
    );
  }

  async function ejecutarSubida(foto: FotoItem) {
    const previo = controllersRef.current.get(foto.localId);
    if (previo) previo.abort();

    const controller = new AbortController();
    controllersRef.current.set(foto.localId, controller);
    actualizarFoto(foto.localId, { estado: "subiendo", errorMensaje: undefined });

    try {
      const ejecucionActual = normalizarEjecucionId(ejecucionId);
      if (!ejecucionActual) {
        // Sin ejecucion.id no hay a dónde enviar: aviso inmediato sin esperar el delay ni llamar fetch.
        setErrorSeleccion(MENSAJE_SIN_EJECUCION);
        throw new Error(MENSAJE_SIN_EJECUCION);
      }

      // Estado de carga simulado y visible (compresión y subida real diferidas).
      await esperar(DELAY_CARGA_SIMULADO_MS);
      if (controller.signal.aborted || !mountedRef.current) return;

      if (simularErrorRef.current) {
        throw new Error(
          "Fallo de red simulado (demo): no se pudo registrar la evidencia. Desactivá «Simular error de carga» y reintentá."
        );
      }

      const file = archivosRef.current.get(foto.localId);
      if (!file) {
        throw new Error("El archivo local ya no está disponible para reintentar.");
      }

      const evidencia = await subirEvidencia(ejecucionActual, file, {
        capturadaEn: foto.capturadaEn,
        idempotencyKey: foto.idempotencyKey,
        signal: controller.signal,
      });
      if (controller.signal.aborted || !mountedRef.current) return;

      actualizarFoto(foto.localId, {
        estado: "registrada",
        evidencia,
        errorMensaje: undefined,
      });
      setErrorSeleccion((prev) => (prev === MENSAJE_SIN_EJECUCION ? null : prev));
    } catch (error) {
      if (controller.signal.aborted || !mountedRef.current) return;
      if (error instanceof Error && error.name === "AbortError") return;
      actualizarFoto(foto.localId, {
        estado: "error",
        errorMensaje: mensajeErrorSubida(error),
      });
    } finally {
      if (controllersRef.current.get(foto.localId) === controller) {
        controllersRef.current.delete(foto.localId);
      }
    }
  }

  function onSeleccionarArchivos(event: ChangeEvent<HTMLInputElement>) {
    // event.target.files es un FileList vivo: hay que copiarlo a array ANTES de limpiar value.
    const archivosSeleccionados = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (archivosSeleccionados.length === 0) return;

    const mensajesRechazo: string[] = [];
    const nuevas: FotoItem[] = [];

    for (const file of archivosSeleccionados) {
      const validacion = validarArchivoEvidencia(file);
      if (!validacion.ok) {
        mensajesRechazo.push(validacion.mensaje);
        continue;
      }
      const localId = generateIdempotencyKey();
      const previewUrl = URL.createObjectURL(file);
      archivosRef.current.set(localId, file);
      previewUrlsRef.current.add(previewUrl);
      nuevas.push({
        localId,
        nombreArchivo: file.name || "foto.jpg",
        bytes: file.size,
        mimeType: normalizarMimeType(file.type) || "image/jpeg",
        previewUrl,
        capturadaEn: new Date().toISOString(),
        estado: "subiendo",
        idempotencyKey: generateIdempotencyKey(),
        origen: "local",
      });
    }

    setErrorSeleccion(
      mensajesRechazo.length > 0 ? mensajesRechazo.join(" ") : null
    );

    if (nuevas.length > 0) {
      setFotos((prev) => [...prev, ...nuevas]);
      for (const foto of nuevas) void ejecutarSubida(foto);
    }
  }

  function onQuitarFoto(foto: FotoItem) {
    const controller = controllersRef.current.get(foto.localId);
    if (controller) controller.abort();
    controllersRef.current.delete(foto.localId);

    archivosRef.current.delete(foto.localId);
    if (foto.previewUrl?.startsWith("blob:")) {
      URL.revokeObjectURL(foto.previewUrl);
      previewUrlsRef.current.delete(foto.previewUrl);
    }
    setFotos((prev) => prev.filter((item) => item.localId !== foto.localId));
  }

  const registradas = fotos.filter((foto) => foto.estado === "registrada").length;

  return (
    <div className="space-y-3 border-t border-ff-border pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-ff-text">Fotos / evidencias</h3>
        <span className="font-ff-data text-xs text-ff-text-muted">
          {registradas} registrada{registradas === 1 ? "" : "s"} · recomendadas
        </span>
      </div>

      <p className="text-xs text-ff-text-muted">
        Previsualización local en el navegador; sin compresión ni Storage real (demo).
        Las fotos son recomendadas y no bloquean completar el trabajo.
      </p>

      {requiereFoto && fotos.length === 0 ? (
        <p className="rounded-lg border border-ff-sync-pending/40 bg-ff-sync-pending/10 p-3 text-xs text-ff-text">
          Este tipo de servicio recomienda adjuntar fotos del trabajo. Es una
          recomendación informativa: no impide completar la OT.
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <label className="inline-flex min-h-10 cursor-pointer items-center rounded-lg border border-ff-primary bg-ff-primary-soft px-3 text-xs font-semibold text-ff-primary hover:opacity-90">
          Tomar foto
          <input
            type="file"
            accept="image/*"
            capture="environment"
            onChange={onSeleccionarArchivos}
            className="sr-only"
            aria-label="Tomar foto con la cámara"
          />
        </label>
        <label className="inline-flex min-h-10 cursor-pointer items-center rounded-lg border border-ff-border bg-white px-3 text-xs font-semibold text-ff-text hover:bg-ff-surface-muted">
          Elegir fotos de archivos
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={onSeleccionarArchivos}
            className="sr-only"
            aria-label="Elegir fotos desde archivos"
          />
        </label>
      </div>

      <label className="flex items-center gap-2 text-xs text-ff-text-muted">
        <input
          type="checkbox"
          checked={simularError}
          onChange={(e) => {
            simularErrorRef.current = e.target.checked;
            setSimularError(e.target.checked);
          }}
          className="accent-ff-primary"
        />
        Simular error de carga (demo: falla el envío para probar «Error» y «Reintentar»)
      </label>

      {errorSeleccion ? (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-lg border border-ff-error/40 bg-ff-sync-error/10 p-3 text-xs text-ff-error"
        >
          <span>{errorSeleccion}</span>
          <button
            type="button"
            onClick={() => setErrorSeleccion(null)}
            className="shrink-0 font-semibold underline"
          >
            Cerrar
          </button>
        </div>
      ) : null}

      {fotos.length === 0 ? (
        <p className="text-xs text-ff-text-muted">
          Todavía no hay fotos adjuntas. Podés tomar una foto o elegirla desde archivos.
        </p>
      ) : (
        <ul aria-live="polite" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {fotos.map((foto) => {
            const visual = ESTADO_VISUAL[foto.estado];
            return (
              <li
                key={foto.localId}
                aria-busy={foto.estado === "subiendo"}
                className={`space-y-2 rounded-lg border bg-ff-bg p-2.5 ${
                  foto.estado === "error" ? "border-ff-error/60" : "border-ff-border"
                }`}
              >
                <div className="relative aspect-square w-full overflow-hidden rounded-md bg-ff-surface-muted">
                  {foto.previewUrl ? (
                    <Image
                      src={foto.previewUrl}
                      alt={`Previsualización de ${foto.nombreArchivo}`}
                      fill
                      unoptimized
                      sizes="(max-width: 640px) 50vw, 180px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center p-2 text-center text-[11px] text-ff-text-muted">
                      Sin URL de lectura (evidencia mock en memoria)
                    </div>
                  )}

                  {foto.estado === "subiendo" ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-white/75">
                      <span
                        aria-hidden="true"
                        className="h-6 w-6 animate-spin rounded-full border-2 border-ff-primary border-t-transparent"
                      />
                      <span className="text-[11px] font-semibold text-ff-primary">
                        Subiendo...
                      </span>
                    </div>
                  ) : null}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span
                    role="status"
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${visual.fondo} ${visual.texto}`}
                  >
                    <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${visual.punto}`} />
                    {visual.etiqueta}
                  </span>
                </div>

                <div className="space-y-0.5">
                  <p className="truncate text-xs font-medium text-ff-text" title={foto.nombreArchivo}>
                    {foto.nombreArchivo}
                  </p>
                  <p className="font-ff-data text-[10px] text-ff-text-muted">
                    {formatBytes(foto.bytes)}
                    {foto.estado === "registrada" && foto.origen === "local"
                      ? " · preview local"
                      : ""}
                  </p>
                </div>

                {foto.estado === "error" ? (
                  <div className="space-y-2">
                    <p role="alert" className="text-[11px] font-medium text-ff-error">
                      {foto.errorMensaje ?? "No se pudo registrar la evidencia."}
                    </p>
                    <button
                      type="button"
                      onClick={() => void ejecutarSubida(foto)}
                      className="inline-flex h-8 w-full items-center justify-center rounded-lg border border-ff-primary bg-white px-2 text-xs font-semibold text-ff-primary hover:bg-ff-primary-soft"
                    >
                      Reintentar
                    </button>
                  </div>
                ) : null}

                {foto.origen === "local" ? (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => onQuitarFoto(foto)}
                      aria-label={`Quitar foto ${foto.nombreArchivo}`}
                      className="text-xs font-semibold text-ff-error hover:underline"
                    >
                      Quitar
                    </button>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
