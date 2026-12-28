"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import type { CambioSync, ListaCambiosSync, ResumenSync } from "@/lib/sync-types";
import { hayPendientesCriticos } from "@/lib/sync-ui";

type Confirmacion = {
  titulo: string;
  detalle: string;
  resolver: (confirmado: boolean) => void;
};

type SyncContextValue = {
  cambios: CambioSync[];
  resumen: ResumenSync | null;
  cargando: boolean;
  recargar: () => Promise<void>;
  actualizarCambioLocal: (id: string, estado: CambioSync["estado"]) => void;
  confirmarSalida: (accion?: string) => Promise<boolean>;
};

const SyncContext = createContext<SyncContextValue | null>(null);

export function useSyncGuard(): SyncContextValue {
  const ctx = useContext(SyncContext);
  if (!ctx) throw new Error("useSyncGuard debe usarse dentro de SyncProvider");
  return ctx;
}

export function SyncProvider({ children }: { children: ReactNode }) {
  const [cambios, setCambios] = useState<CambioSync[]>([]);
  const [resumen, setResumen] = useState<ResumenSync | null>(null);
  const [cargando, setCargando] = useState(true);
  const [confirmacion, setConfirmacion] = useState<Confirmacion | null>(null);

  const recargar = useCallback(async () => {
    setCargando(true);
    try {
      const res = await fetch("/api/v1/sync/cambios", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as ListaCambiosSync;
      setCambios(data.items);
      setResumen(data.resumen);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    let activo = true;
    async function cargarInicial() {
      try {
        const res = await fetch("/api/v1/sync/cambios", { cache: "no-store" });
        if (!res.ok || !activo) return;
        const data = (await res.json()) as ListaCambiosSync;
        if (!activo) return;
        setCambios(data.items);
        setResumen(data.resumen);
      } finally {
        if (activo) setCargando(false);
      }
    }
    void cargarInicial();
    return () => {
      activo = false;
    };
  }, []);

  const criticos = hayPendientesCriticos(cambios);
  useEffect(() => {
    if (!criticos) return;
    function onBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [criticos]);

  const actualizarCambioLocal = useCallback((id: string, estado: CambioSync["estado"]) => {
    setCambios((prev) => prev.map((c) => (c.id === id ? { ...c, estado } : c)));
  }, []);

  const confirmarSalida = useCallback(async (accion = "abandonar esta pantalla"): Promise<boolean> => {
    if (!hayPendientesCriticos(cambios)) return true;
    return new Promise<boolean>((resolver) => {
      setConfirmacion({
        titulo: "Tienes cambios críticos pendientes",
        detalle: `Hay ${resumen?.criticos_pendientes ?? cambios.filter((c) => c.critico && c.estado !== "sincronizado").length} operaciones críticas sin sincronizar. Si ${accion}, podrías perder los cambios locales. ¿Deseas continuar?`,
        resolver,
      });
    });
  }, [cambios, resumen]);

  function responder(confirmado: boolean) {
    if (!confirmacion) return;
    confirmacion.resolver(confirmado);
    setConfirmacion(null);
  }

  return (
    <SyncContext.Provider value={{ cambios, resumen, cargando, recargar, actualizarCambioLocal, confirmarSalida }}>
      {children}
      {confirmacion ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="sync-salida-titulo"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div className="w-full max-w-sm rounded-xl border border-ff-border bg-ff-surface p-5 shadow-lg">
            <div className="flex items-start gap-3">
              <span className="mt-1 inline-block h-3 w-3 shrink-0 rounded-full bg-ff-sync-pending" />
              <div>
                <h2 id="sync-salida-titulo" className="text-base font-semibold text-ff-text">
                  {confirmacion.titulo}
                </h2>
                <p className="mt-2 text-sm text-ff-text-muted">{confirmacion.detalle}</p>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => responder(false)}
                className="rounded-lg border border-ff-border bg-white px-3 py-2 text-sm text-ff-text hover:bg-ff-bg"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => responder(true)}
                className="rounded-lg bg-ff-error px-3 py-2 text-sm font-medium text-ff-inverse hover:opacity-90"
              >
                Salir de todos modos
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </SyncContext.Provider>
  );
}
