import type { CambioSync, SyncEstado } from "@/lib/sync-types";

export const ETIQUETA_SYNC: Record<SyncEstado, string> = {
  guardado_local: "Guardado local",
  pendiente: "Pendiente",
  sincronizando: "Sincronizando",
  sincronizado: "Sincronizado",
  error: "Error",
};

export const COLOR_SYNC: Record<SyncEstado, { texto: string; fondo: string; punto: string }> = {
  guardado_local: { texto: "text-ff-sync-local", fondo: "bg-ff-sync-local/10", punto: "bg-ff-sync-local" },
  pendiente: { texto: "text-ff-sync-pending", fondo: "bg-ff-sync-pending/10", punto: "bg-ff-sync-pending" },
  sincronizando: { texto: "text-ff-sync-syncing", fondo: "bg-ff-sync-syncing/10", punto: "bg-ff-sync-syncing" },
  sincronizado: { texto: "text-ff-sync-ok", fondo: "bg-ff-sync-ok/10", punto: "bg-ff-sync-ok" },
  error: { texto: "text-ff-sync-error", fondo: "bg-ff-sync-error/10", punto: "bg-ff-sync-error" },
};

export function hayPendientesCriticos(cambios: CambioSync[]): boolean {
  return cambios.some((c) => c.critico && c.estado !== "sincronizado");
}
