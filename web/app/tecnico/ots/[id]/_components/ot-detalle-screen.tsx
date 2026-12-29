"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ApiConflictError,
  ApiHttpError,
  fetchHistorialEquipo,
  fetchOtDetalle,
  generateIdempotencyKey,
  postTransicionOt,
  type HistorialEquipoItem,
  type OTDetalle,
} from "@/lib/api/ots-tecnico-client";
import {
  isOtEstado,
  TRANSICIONES_CAMPO,
  TRANSICIONES_CAMPO_REGLA,
  type Perfil,
  type TransicionCampoEvento,
} from "@/lib/api/openapi-types";
import {
  ESTADO_LABELS,
  PRIORIDAD_LABELS,
  estadoBadgeClass,
  formatFechaHora,
  formatVentana,
  prioridadBadgeClass,
} from "@/lib/ots-ui";
import { EjecucionPanel } from "./ejecucion-panel";
import { ConformidadPanel } from "./conformidad-panel";

type Props = { otId: string; perfil: Perfil };

const ETIQUETAS_TRANSICION: Record<TransicionCampoEvento, string> = {
  iniciar_viaje: "Iniciar viaje",
  iniciar_trabajo: "Iniciar trabajo",
  completar_trabajo: "Completar trabajo",
};

const HISTORIAL_PAGE_SIZE = 10;

function describeError(error: unknown): { mensaje: string; sesionExpirada: boolean } {
  if (error instanceof ApiHttpError) {
    if (error.status === 401) {
      return { mensaje: "Tu sesión expiró. Volvé a iniciar sesión.", sesionExpirada: true };
    }
    if (error.status === 403) {
      return { mensaje: "No tenés acceso a esta OT.", sesionExpirada: false };
    }
    if (error.status === 404) {
      return { mensaje: "No encontramos esta OT.", sesionExpirada: false };
    }
    return {
      mensaje: error.message || "No se pudo cargar el detalle de la OT.",
      sesionExpirada: false,
    };
  }
  return { mensaje: "Error de conexión. Intentá nuevamente.", sesionExpirada: false };
}

function Bloque({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2 rounded-xl border border-ff-border bg-ff-surface p-4">
      <h2 className="font-ff-data text-[11px] uppercase tracking-widest text-ff-text-muted">
        {titulo}
      </h2>
      {children}
    </section>
  );
}

export function OtDetalleScreen({ otId, perfil }: Props) {
  const [detalle, setDetalle] = useState<OTDetalle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sesionExpirada, setSesionExpirada] = useState(false);
  const [intentos, setIntentos] = useState(0);

  const [historial, setHistorial] = useState<HistorialEquipoItem[]>([]);
  const [historialTotal, setHistorialTotal] = useState(0);
  const [historialPage, setHistorialPage] = useState(1);
  const [historialCargado, setHistorialCargado] = useState(false);
  const [historialError, setHistorialError] = useState<string | null>(null);
  const [historialIntentos, setHistorialIntentos] = useState(0);
  const [cargandoMas, setCargandoMas] = useState(false);

  const [enviando, setEnviando] = useState<TransicionCampoEvento | null>(null);
  const [confirmando, setConfirmando] = useState<TransicionCampoEvento | null>(null);
  const [accionError, setAccionError] = useState<string | null>(null);
  const [conflicto, setConflicto] = useState<{
    mensaje: string;
    estadoActual: string | null;
  } | null>(null);
  const [avisoExito, setAvisoExito] = useState<string | null>(null);
  const [puertasCompletarCumplidas, setPuertasCompletarCumplidas] = useState(false);
  const idempotenciaRef = useRef<string | null>(null);
  const confirmacionAccionRef = useRef<HTMLDivElement | null>(null);
  const enfocarConfirmacionRef = useRef(false);

  useEffect(() => {
    let activo = true;
    void (async () => {
      try {
        const res = await fetchOtDetalle(otId);
        if (!activo) return;
        setDetalle(res);
        setError(null);
        setSesionExpirada(false);
      } catch (e) {
        if (!activo) return;
        const { mensaje, sesionExpirada: expirada } = describeError(e);
        setError(mensaje);
        setSesionExpirada(expirada);
        setDetalle(null);
      } finally {
        if (activo) setLoading(false);
      }
    })();
    return () => {
      activo = false;
    };
  }, [otId, intentos]);

  const equipoId = detalle?.equipo.id ?? null;

  useEffect(() => {
    if (!equipoId) return;
    let activo = true;
    void (async () => {
      try {
        const res = await fetchHistorialEquipo(equipoId, {
          page: 1,
          page_size: HISTORIAL_PAGE_SIZE,
        });
        if (!activo) return;
        setHistorial(res.items);
        setHistorialTotal(res.total);
        setHistorialPage(1);
        setHistorialError(null);
        setHistorialCargado(true);
      } catch {
        if (!activo) return;
        setHistorialError("No se pudo cargar el historial del equipo.");
        setHistorialCargado(true);
      }
    })();
    return () => {
      activo = false;
    };
  }, [equipoId, historialIntentos]);

  function onReintentar() {
    setLoading(true);
    setError(null);
    setIntentos((n) => n + 1);
  }

  function onReintentarHistorial() {
    setHistorialCargado(false);
    setHistorialError(null);
    setHistorialIntentos((n) => n + 1);
  }

  async function onCargarMasHistorial() {
    if (!equipoId) return;
    setCargandoMas(true);
    try {
      const res = await fetchHistorialEquipo(equipoId, {
        page: historialPage + 1,
        page_size: HISTORIAL_PAGE_SIZE,
      });
      setHistorial((prev) => [...prev, ...res.items]);
      setHistorialTotal(res.total);
      setHistorialPage(res.page);
    } catch {
      setHistorialError("No se pudo cargar más historial del equipo.");
    } finally {
      setCargandoMas(false);
    }
  }

  const esDueno =
    perfil.rol === "tecnico" &&
    !!detalle?.asignaciones.some((a) => a.es_dueno && a.tecnico.id === perfil.id);

  const accionesPermitidas: TransicionCampoEvento[] =
    detalle && esDueno
      ? TRANSICIONES_CAMPO.filter(
          (evento) => TRANSICIONES_CAMPO_REGLA[evento].desde === detalle.estado
        )
      : [];

  const puertasCompletarOk =
    detalle?.estado === "en_ejecucion" &&
    esDueno &&
    puertasCompletarCumplidas;

  useEffect(() => {
    if (confirmando && enfocarConfirmacionRef.current) {
      enfocarConfirmacionRef.current = false;
      confirmacionAccionRef.current?.scrollIntoView({ block: "nearest" });
      confirmacionAccionRef.current?.focus();
    }
  }, [confirmando]);

  function refrescarDetalle() {
    idempotenciaRef.current = null;
    setConflicto(null);
    setAccionError(null);
    setAvisoExito(null);
    setConfirmando(null);
    setError(null);
    setLoading(true);
    setIntentos((n) => n + 1);
  }

  function solicitarCompletarTrabajo() {
    if (enviando !== null || !puertasCompletarOk) return;
    setAccionError(null);
    setConflicto(null);
    setAvisoExito(null);
    enfocarConfirmacionRef.current = true;
    setConfirmando("completar_trabajo");
  }

  async function ejecutarTransicion(evento: TransicionCampoEvento) {
    if (!detalle) return;
    if (evento === "completar_trabajo" && !puertasCompletarOk) {
      setConfirmando(null);
      setAccionError(
        "No se puede completar el trabajo: faltan cumplir las puertas (checklist 100% con justificación en N/A y al menos 1 nota u observación; las fotos no bloquean)."
      );
      return;
    }
    setEnviando(evento);
    setAccionError(null);
    setConflicto(null);
    setAvisoExito(null);
    if (!idempotenciaRef.current) idempotenciaRef.current = generateIdempotencyKey();
    try {
      const actualizado = await postTransicionOt(
        detalle.id,
        { evento, estado_esperado: detalle.estado },
        { idempotencyKey: idempotenciaRef.current }
      );
      idempotenciaRef.current = null;
      setConfirmando(null);
      setDetalle(actualizado);
      setAvisoExito(`Estado actualizado a «${ESTADO_LABELS[actualizado.estado]}».`);
      setHistorialCargado(false);
      setHistorialError(null);
      setHistorialIntentos((n) => n + 1);
    } catch (e) {
      if (e instanceof ApiConflictError) {
        idempotenciaRef.current = null;
        setConfirmando(null);
        setConflicto({
          mensaje: e.message || "El estado de la OT cambió en el servidor.",
          estadoActual: e.estadoActual ?? null,
        });
      } else if (e instanceof ApiHttpError) {
        setAccionError(
          e.status === 401
            ? "Tu sesión expiró. Volvé a iniciar sesión."
            : e.message || "No se pudo registrar la transición."
        );
      } else {
        setAccionError("Error de conexión. Intentá nuevamente con la misma acción.");
      }
    } finally {
      setEnviando(null);
    }
  }

  return (
    <section className="space-y-4">
      <Link
        href="/tecnico"
        className="inline-flex items-center gap-1 text-xs font-semibold text-ff-primary hover:underline"
      >
        ← Volver a Mis OTs
      </Link>

      {loading ? (
        <div role="status" aria-live="polite" className="space-y-3">
          <p className="text-sm text-ff-text-muted">Cargando detalle de la OT...</p>
          <div className="h-36 animate-pulse rounded-xl border border-ff-border bg-ff-surface p-4" />
          <div className="h-36 animate-pulse rounded-xl border border-ff-border bg-ff-surface p-4" />
        </div>
      ) : null}

      {!loading && error ? (
        <div
          role="alert"
          className="space-y-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#991B1B]"
        >
          <p>{error}</p>
          <div className="flex gap-2">
            {sesionExpirada ? (
              <a
                href="/login"
                className="inline-flex h-9 items-center rounded-lg bg-ff-primary px-3 text-xs font-semibold text-white"
              >
                Ir a iniciar sesión
              </a>
            ) : null}
            <button
              type="button"
              onClick={onReintentar}
              className="inline-flex h-9 items-center rounded-lg border border-[#FECACA] bg-white px-3 text-xs font-semibold text-[#991B1B]"
            >
              Reintentar
            </button>
          </div>
        </div>
      ) : null}

      {!loading && !error && detalle ? (
        <>
          <div className="space-y-2">
            <p className="font-ff-data text-xs uppercase tracking-widest text-ff-primary">
              Detalle de OT
            </p>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h1 className="font-ff-data text-xl font-semibold text-ff-text">{detalle.codigo}</h1>
              <div className="flex flex-wrap gap-1.5">
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${prioridadBadgeClass(detalle.prioridad)}`}
                >
                  Prioridad {PRIORIDAD_LABELS[detalle.prioridad]}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${estadoBadgeClass(detalle.estado)}`}
                >
                  {ESTADO_LABELS[detalle.estado]}
                </span>
              </div>
            </div>
            {detalle.estado_actualizado_en ? (
              <p className="text-xs text-ff-text-muted">
                Estado actualizado: {formatFechaHora(detalle.estado_actualizado_en)}
              </p>
            ) : null}
          </div>

          <Bloque titulo="Acciones de campo">
            {conflicto ? (
              <div
                role="alert"
                className="space-y-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#991B1B]"
              >
                <p className="font-semibold">El estado cambió en el servidor</p>
                <p>{conflicto.mensaje}</p>
                {conflicto.estadoActual ? (
                  <p>
                    Estado actual:{" "}
                    {isOtEstado(conflicto.estadoActual)
                      ? ESTADO_LABELS[conflicto.estadoActual]
                      : conflicto.estadoActual}
                  </p>
                ) : null}
                <p>No se aplicó el cambio. Refrescá el detalle para ver el estado vigente.</p>
                <button
                  type="button"
                  onClick={refrescarDetalle}
                  className="inline-flex h-9 items-center rounded-lg bg-ff-primary px-3 font-semibold text-white"
                >
                  Refrescar detalle
                </button>
              </div>
            ) : null}
            {accionError ? (
              <div
                role="alert"
                className="space-y-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#991B1B]"
              >
                <p>{accionError}</p>
                {accionError.includes("sesión expiró") ? (
                  <a
                    href="/login"
                    className="inline-flex h-9 items-center rounded-lg bg-ff-primary px-3 font-semibold text-white"
                  >
                    Ir a iniciar sesión
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={refrescarDetalle}
                    className="inline-flex h-9 items-center rounded-lg border border-[#FECACA] bg-white px-3 font-semibold"
                  >
                    Refrescar detalle
                  </button>
                )}
              </div>
            ) : null}
            {avisoExito ? (
              <p
                role="status"
                className="rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] p-3 text-xs font-medium text-[#166534]"
              >
                {avisoExito}
              </p>
            ) : null}
            {!conflicto && accionesPermitidas.length === 0 ? (
              <p className="text-xs text-ff-text-muted">
                No hay transiciones de campo disponibles para este estado o no sos el técnico dueño.
              </p>
            ) : null}
            {!conflicto && confirmando ? (
              <div
                ref={confirmacionAccionRef}
                tabIndex={-1}
                className="space-y-2 rounded-lg border border-ff-border bg-ff-bg p-3 text-xs"
              >
                <p className="font-semibold text-ff-text">
                  ¿Confirmás «{ETIQUETAS_TRANSICION[confirmando]}»?
                </p>
                <p className="text-ff-text-muted">
                  Se cerrará la ejecución y la OT pasará a «Pendiente conformidad». Esta acción no se
                  puede deshacer.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={enviando !== null}
                    onClick={() => void ejecutarTransicion(confirmando)}
                    className="inline-flex h-9 items-center rounded-lg bg-ff-primary px-3 font-semibold text-white disabled:opacity-60"
                  >
                    {enviando === confirmando ? "Registrando..." : "Confirmar y completar"}
                  </button>
                  <button
                    type="button"
                    disabled={enviando !== null}
                    onClick={() => setConfirmando(null)}
                    className="inline-flex h-9 items-center rounded-lg border border-ff-border bg-white px-3 text-ff-text"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            ) : null}
            {!conflicto && !confirmando && accionesPermitidas.length > 0 ? (
              <div className="space-y-2">
                <div className="flex flex-wrap gap-2">
                  {accionesPermitidas.map((evento) => {
                    const bloqueadoPorPuertas =
                      evento === "completar_trabajo" && !puertasCompletarOk;
                    return (
                      <button
                        key={evento}
                        type="button"
                        disabled={enviando !== null || bloqueadoPorPuertas}
                        aria-describedby={
                          bloqueadoPorPuertas ? "puertas-completar-ayuda" : undefined
                        }
                        onClick={() => {
                          if (evento === "completar_trabajo") solicitarCompletarTrabajo();
                          else void ejecutarTransicion(evento);
                        }}
                        className="inline-flex h-10 items-center rounded-lg bg-ff-primary px-4 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60"
                      >
                        {enviando === evento ? "Registrando..." : ETIQUETAS_TRANSICION[evento]}
                      </button>
                    );
                  })}
                </div>
                {detalle.estado === "en_ejecucion" && !puertasCompletarOk ? (
                  <p id="puertas-completar-ayuda" className="text-xs text-ff-text-muted">
                    Para habilitar «Completar trabajo» faltan puertas en el panel
                    «Ejecución en campo»: checklist 100% (con justificación en cada N/A)
                    y al menos 1 nota u observación. Las fotos no bloquean.
                  </p>
                ) : null}
              </div>
            ) : null}
          </Bloque>

          {detalle.estado === "en_ejecucion" && esDueno ? (
            <EjecucionPanel
              key={`${detalle.id}-${detalle.ultima_ejecucion?.id ?? "sin-ejecucion"}`}
              ejecucion={detalle.ultima_ejecucion}
              plantillaChecklist={detalle.plantilla_checklist}
              requiereFoto={detalle.tipo_servicio.requiere_foto ?? false}
              enviandoCompletar={enviando === "completar_trabajo"}
              bloqueadoAccion={enviando !== null || Boolean(conflicto)}
              onCompletarTrabajo={solicitarCompletarTrabajo}
              onPuertasChange={setPuertasCompletarCumplidas}
            />
          ) : null}

          {detalle.estado === "pendiente_conformidad" ? (
            <ConformidadPanel
              key={`conformidad-${detalle.id}-${detalle.ultima_ejecucion?.id ?? "sin-ejecucion"}`}
              otId={detalle.id}
              otCodigo={detalle.codigo}
              estadoOt={detalle.estado}
              ejecucion={detalle.ultima_ejecucion}
              clienteNombre={detalle.cliente.nombre}
              puedeRegistrar={esDueno}
              bloqueado={enviando !== null}
              onDetalleActualizado={setDetalle}
            />
          ) : null}

          <Bloque titulo="Servicio y ventana">
            <p className="text-sm font-semibold text-ff-text">{detalle.tipo_servicio.nombre}</p>
            <p className="font-ff-data text-xs text-ff-text">
              {formatVentana(detalle.ventana_inicio, detalle.ventana_fin)}
            </p>
            {detalle.duracion_min ? (
              <p className="text-xs text-ff-text-muted">Duración estimada: {detalle.duracion_min} min</p>
            ) : null}
            <p className="text-sm text-ff-text-muted">
              {detalle.descripcion || "Sin descripción registrada."}
            </p>
          </Bloque>

          <Bloque titulo="Cliente y sede">
            <p className="text-sm font-semibold text-ff-text">{detalle.cliente.nombre}</p>
            {detalle.cliente.contacto ? (
              <p className="text-xs text-ff-text-muted">Contacto: {detalle.cliente.contacto}</p>
            ) : null}
            {detalle.cliente.telefono ? (
              <p className="text-xs text-ff-text-muted">Teléfono: {detalle.cliente.telefono}</p>
            ) : null}
            <div className="border-t border-ff-border pt-2">
              <p className="text-sm font-medium text-ff-text">{detalle.sede.nombre}</p>
              <p className="text-xs text-ff-text-muted">{detalle.sede.direccion}</p>
              {detalle.sede.referencia ? (
                <p className="text-xs text-ff-text-muted">
                  Acceso: {detalle.sede.referencia}
                </p>
              ) : null}
              <p className="text-xs text-ff-text-muted">{detalle.sede.ciudad}</p>
            </div>
          </Bloque>

          <Bloque titulo="Equipo">
            <p className="text-sm font-semibold text-ff-text">{detalle.equipo.nombre}</p>
            {detalle.equipo.marca || detalle.equipo.modelo ? (
              <p className="text-xs text-ff-text-muted">
                {[detalle.equipo.marca, detalle.equipo.modelo].filter(Boolean).join(" · ")}
              </p>
            ) : null}
            {detalle.equipo.numero_serie ? (
              <p className="font-ff-data text-xs text-ff-text-muted">
                Serie: {detalle.equipo.numero_serie}
              </p>
            ) : null}
            {detalle.equipo.criticidad ? (
              <p className="text-xs text-ff-text-muted">
                Criticidad: {PRIORIDAD_LABELS[detalle.equipo.criticidad]}
              </p>
            ) : null}
          </Bloque>

          <Bloque titulo="Técnicos asignados">
            {detalle.asignaciones.length === 0 ? (
              <p className="text-xs text-ff-text-muted">Sin asignaciones activas.</p>
            ) : (
              <ul className="space-y-2">
                {detalle.asignaciones.map((a) => (
                  <li key={a.id} className="flex items-start justify-between gap-2 text-xs">
                    <div>
                      <p className="font-medium text-ff-text">{a.tecnico.nombre}</p>
                      <p className="font-ff-data text-ff-text-muted">
                        {formatVentana(a.ventana_inicio, a.ventana_fin)}
                      </p>
                    </div>
                    {a.es_dueno ? (
                      <span className="rounded-full bg-ff-primary-soft px-2 py-0.5 text-[11px] font-semibold text-ff-primary">
                        Dueño
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </Bloque>

          <Bloque titulo="Historial de la OT">
            {detalle.historial.length === 0 ? (
              <p className="text-xs text-ff-text-muted">Sin movimientos registrados.</p>
            ) : (
              <ol className="space-y-2">
                {detalle.historial.map((h, idx) => (
                  <li key={`${h.ocurrido_en}-${idx}`} className="border-l-2 border-ff-border pl-3 text-xs">
                    <p className="font-medium text-ff-text">
                      {h.estado_anterior ? `${ESTADO_LABELS[h.estado_anterior]} → ` : ""}
                      {ESTADO_LABELS[h.estado_nuevo]}
                    </p>
                    <p className="text-ff-text-muted">
                      {h.evento} · {formatFechaHora(h.ocurrido_en)}
                      {h.actor ? ` · ${h.actor.nombre}` : ""}
                    </p>
                    {h.motivo ? <p className="text-ff-text-muted">{h.motivo}</p> : null}
                  </li>
                ))}
              </ol>
            )}
          </Bloque>

          <Bloque titulo="Historial del equipo">
            {!historialCargado && !historialError ? (
              <p role="status" className="text-xs text-ff-text-muted">
                Cargando historial del equipo...
              </p>
            ) : null}
            {historialError ? (
              <div role="alert" className="space-y-2 text-xs text-[#991B1B]">
                <p>{historialError}</p>
                <button
                  type="button"
                  onClick={onReintentarHistorial}
                  className="inline-flex h-8 items-center rounded-lg border border-[#FECACA] bg-white px-3 font-semibold"
                >
                  Reintentar
                </button>
              </div>
            ) : null}
            {historialCargado && !historialError && historial.length === 0 ? (
              <p className="text-xs text-ff-text-muted">
                No hay intervenciones anteriores registradas para este equipo.
              </p>
            ) : null}
            {historial.length > 0 ? (
              <div className="space-y-3">
                <p className="text-xs text-ff-text-muted">
                  {historial.length} de {historialTotal} intervenciones
                </p>
                <ol className="space-y-2">
                  {historial.map((item) => (
                    <li
                      key={`${item.ot_id}-${item.fecha}`}
                      className="rounded-lg border border-ff-border bg-ff-bg p-3 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-ff-data font-semibold text-ff-primary">
                          {item.codigo}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${estadoBadgeClass(item.estado)}`}
                        >
                          {ESTADO_LABELS[item.estado]}
                        </span>
                      </div>
                      <p className="mt-1 text-ff-text">{item.resumen}</p>
                      <p className="mt-1 text-ff-text-muted">
                        {formatFechaHora(item.fecha)}
                        {item.tecnico ? ` · ${item.tecnico.nombre}` : ""}
                      </p>
                    </li>
                  ))}
                </ol>
                {historial.length < historialTotal ? (
                  <button
                    type="button"
                    onClick={onCargarMasHistorial}
                    disabled={cargandoMas}
                    className="h-9 w-full rounded-lg border border-ff-border bg-white text-xs font-semibold text-ff-primary disabled:opacity-60"
                  >
                    {cargandoMas ? "Cargando..." : "Cargar más historial"}
                  </button>
                ) : null}
              </div>
            ) : null}
          </Bloque>
        </>
      ) : null}
    </section>
  );
}
