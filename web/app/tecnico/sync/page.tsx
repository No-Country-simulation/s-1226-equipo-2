"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { MouseEvent } from "react";
import { useSyncGuard } from "@/app/tecnico/_components/sync-provider";
import { COLOR_SYNC, ETIQUETA_SYNC } from "@/lib/sync-ui";
import { leerErrorApi, mensajeAmigableError } from "@/lib/api/errores";
import type { CambioSync } from "@/lib/sync-types";

export default function PaginaSync() {
  const router = useRouter();
  const { cambios, resumen, cargando, recargar, actualizarCambioLocal, confirmarSalida } = useSyncGuard();
  const [reintentando, setReintentando] = useState<string | null>(null);
  const [refrescando, setRefrescando] = useState<string | null>(null);
  const [simulando, setSimulando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  const pendientes = cambios.filter((c) => c.estado !== "sincronizado");
  const sincronizados = cambios.filter((c) => c.estado === "sincronizado");
  const estadoAgregado = resumen?.estado_agregado ?? "sincronizado";
  const colorAgregado = COLOR_SYNC[estadoAgregado];

  async function volver(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    const permitido = await confirmarSalida("salir del panel de sincronización");
    if (permitido) router.push("/tecnico");
  }

  async function reintentar(cambio: CambioSync) {
    setAviso(null);
    setReintentando(cambio.id);
    actualizarCambioLocal(cambio.id, "sincronizando");
    try {
      const res = await fetch(
        `/api/v1/sync/cambios/${encodeURIComponent(cambio.id)}/reintentar`,
        { method: "POST" }
      );
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        const err = leerErrorApi(res.status, body, "No se pudo reintentar el cambio.");
        setAviso(mensajeAmigableError(err));
      }
      await recargar();
    } finally {
      setReintentando(null);
    }
  }

  async function refrescarConflicto(cambio: CambioSync) {
    setAviso(null);
    setRefrescando(cambio.id);
    try {
      const res = await fetch(
        `/api/v1/sync/cambios/${encodeURIComponent(cambio.id)}/refrescar`,
        { method: "POST" }
      );
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        setAviso(leerErrorApi(res.status, body, "No se pudo refrescar el estado del servidor.").mensaje);
      } else {
        const data = (await res.json()) as { cambio: CambioSync };
        setAviso(
          `Datos de ${data.cambio.ot_codigo} actualizados: estado actual en servidor '${data.cambio.conflicto?.estado_actual ?? "—"}'. Revisá tu cambio local antes de reintentar.`
        );
      }
      await recargar();
    } finally {
      setRefrescando(null);
    }
  }

  async function simularConflicto() {
    setAviso(null);
    setSimulando(true);
    try {
      const res = await fetch("/api/v1/sync/simular-conflicto", { method: "POST" });
      if (res.ok) {
        setAviso("Conflicto 409 simulado: reintentá el cambio marcado para ver el banner y el refresco.");
      }
      await recargar();
    } finally {
      setSimulando(false);
    }
  }

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <a href="/tecnico" onClick={volver} className="text-sm text-ff-primary hover:underline">
          ← Volver
        </a>
        <button
          type="button"
          onClick={() => void recargar()}
          disabled={cargando}
          className="rounded-lg border border-ff-border bg-ff-surface px-3 py-1.5 text-xs text-ff-text hover:bg-ff-bg disabled:opacity-70"
        >
          {cargando ? "Actualizando..." : "Refrescar"}
        </button>
      </div>

      <div>
        <p className="font-ff-data text-xs uppercase tracking-widest text-ff-primary">T6 · Sync</p>
        <h1 className="text-2xl font-semibold text-ff-text">Sincronización</h1>
        <p className="mt-1 text-sm text-ff-text-muted">
          Cola simulada para la demo. Los cambios locales se conservan ante errores y conflictos.
        </p>
      </div>

      <div className="rounded-xl border border-ff-border bg-ff-surface p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium text-ff-text">Estado general</span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${colorAgregado.fondo} ${colorAgregado.texto}`}
          >
            <span className={`h-2 w-2 rounded-full ${colorAgregado.punto}`} />
            {ETIQUETA_SYNC[estadoAgregado]}
          </span>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-lg bg-ff-bg p-2">
            <p className="font-ff-data text-lg font-semibold text-ff-text">{resumen?.pendientes ?? 0}</p>
            <p className="text-xs text-ff-text-muted">Pendientes</p>
          </div>
          <div className="rounded-lg bg-ff-bg p-2">
            <p className="font-ff-data text-lg font-semibold text-ff-sync-error">{resumen?.errores ?? 0}</p>
            <p className="text-xs text-ff-text-muted">Errores</p>
          </div>
          <div className="rounded-lg bg-ff-bg p-2">
            <p className="font-ff-data text-lg font-semibold text-ff-sync-pending">
              {resumen?.criticos_pendientes ?? 0}
            </p>
            <p className="text-xs text-ff-text-muted">Críticos</p>
          </div>
        </div>
      </div>

      {aviso ? (
        <div
          role="alert"
          className="rounded-xl border border-ff-warning/40 bg-ff-warning/10 p-3 text-sm text-ff-text"
        >
          {aviso}
        </div>
      ) : null}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => void simularConflicto()}
          disabled={simulando}
          className="rounded-lg border border-ff-error/40 bg-ff-surface px-3 py-1.5 text-xs font-medium text-ff-sync-error hover:bg-ff-error/5 disabled:opacity-70"
        >
          {simulando ? "Simulando..." : "Simular conflicto 409"}
        </button>
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-ff-text">Pendientes y errores</h2>
        {pendientes.length === 0 ? (
          <div className="rounded-xl border border-ff-border bg-ff-surface p-4 text-sm text-ff-text-muted">
            No hay cambios pendientes ni errores.
          </div>
        ) : null}
        {pendientes.map((cambio) => {
          const color = COLOR_SYNC[cambio.estado];
          const enCurso = reintentando === cambio.id;
          return (
            <article
              key={cambio.id}
              className="rounded-xl border border-ff-border bg-ff-surface p-4 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-ff-data text-xs font-semibold text-ff-text">{cambio.ot_codigo}</span>
                  <span className="rounded bg-ff-surface-muted px-2 py-0.5 text-xs text-ff-text-muted">
                    {cambio.tipo}
                  </span>
                  {cambio.critico ? (
                    <span className="rounded bg-ff-warning/15 px-2 py-0.5 text-xs font-medium text-ff-text">
                      Crítico
                    </span>
                  ) : null}
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ${color.fondo} ${color.texto}`}
                >
                  <span className={`h-2 w-2 rounded-full ${color.punto}`} />
                  {ETIQUETA_SYNC[cambio.estado]}
                </span>
              </div>
              <p className="mt-2 text-sm text-ff-text">{cambio.descripcion}</p>
              {cambio.error_mensaje ? (
                <p className="mt-2 text-xs text-ff-sync-error">{cambio.error_mensaje}</p>
              ) : null}

              {cambio.conflicto ? (
                <div className="mt-3 space-y-2 rounded-lg border border-ff-error/30 bg-ff-error/5 p-3">
                  <p className="text-xs font-semibold text-ff-sync-error">
                    Conflicto 409 · estado_esperado: {cambio.conflicto.estado_esperado} · estado_actual:{" "}
                    {cambio.conflicto.estado_actual}
                  </p>
                  <p className="text-xs text-ff-text">{cambio.conflicto.mensaje}</p>
                  {cambio.payload_local ? (
                    <div className="rounded border border-ff-border bg-ff-surface p-2">
                      <p className="text-xs font-medium text-ff-text">Cambio local conservado</p>
                      <pre className="mt-1 overflow-x-auto font-ff-data text-[11px] text-ff-text-muted">
                        {JSON.stringify(cambio.payload_local, null, 2)}
                      </pre>
                    </div>
                  ) : null}
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => void refrescarConflicto(cambio)}
                      disabled={refrescando === cambio.id}
                      className="rounded-lg border border-ff-border bg-ff-surface px-3 py-1.5 text-xs font-medium text-ff-text hover:bg-ff-bg disabled:opacity-70"
                    >
                      {refrescando === cambio.id ? "Refrescando..." : "Refrescar datos del servidor"}
                    </button>
                    <button
                      type="button"
                      onClick={() => void reintentar(cambio)}
                      disabled={!cambio.revisado || enCurso}
                      className="rounded-lg bg-ff-primary px-3 py-1.5 text-xs font-medium text-ff-inverse hover:opacity-90 disabled:opacity-50"
                    >
                      {enCurso ? "Sincronizando..." : "Reintentar tras revisión"}
                    </button>
                  </div>
                  {!cambio.revisado ? (
                    <p className="text-[11px] text-ff-text-muted">
                      Refrescá y revisá el estado del servidor antes de reintentar.
                    </p>
                  ) : null}
                </div>
              ) : (
                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    onClick={() => void reintentar(cambio)}
                    disabled={enCurso}
                    className="rounded-lg bg-ff-primary px-3 py-1.5 text-xs font-medium text-ff-inverse hover:opacity-90 disabled:opacity-70"
                  >
                    {enCurso ? "Sincronizando..." : "Reintentar"}
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {sincronizados.length > 0 ? (
        <div className="space-y-2">
          <h2 className="text-sm font-semibold text-ff-text">Sincronizados</h2>
          {sincronizados.map((cambio) => (
            <div
              key={cambio.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-ff-border bg-ff-surface p-3"
            >
              <div className="min-w-0">
                <p className="font-ff-data text-xs font-semibold text-ff-text">{cambio.ot_codigo}</p>
                <p className="truncate text-xs text-ff-text-muted">{cambio.descripcion}</p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-ff-sync-ok/10 px-2 py-0.5 text-xs font-medium text-ff-sync-ok">
                <span className="h-2 w-2 rounded-full bg-ff-sync-ok" />
                Sincronizado
              </span>
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}
