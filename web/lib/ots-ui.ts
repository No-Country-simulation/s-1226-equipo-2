import { OT_ESTADOS, type OtEstado, type Prioridad } from "@/lib/api/openapi-types";

export const ESTADO_LABELS: Record<OtEstado, string> = {
  pendiente: "Pendiente",
  asignada: "Asignada",
  reprogramada: "Reprogramada",
  en_camino: "En camino",
  en_ejecucion: "En ejecución",
  pendiente_conformidad: "Pendiente conformidad",
  finalizada: "Finalizada",
  cancelada: "Cancelada",
};

export const PRIORIDAD_LABELS: Record<Prioridad, string> = {
  baja: "Baja",
  media: "Media",
  alta: "Alta",
  critica: "Crítica",
};

export const ESTADO_OPTIONS = OT_ESTADOS.map((estado) => ({
  value: estado,
  label: ESTADO_LABELS[estado],
}));

export function hoyIso(): string {
  const now = new Date();
  const anio = now.getFullYear();
  const mes = String(now.getMonth() + 1).padStart(2, "0");
  const dia = String(now.getDate()).padStart(2, "0");
  return `${anio}-${mes}-${dia}`;
}

const formatoVentana = new Intl.DateTimeFormat("es-CO", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "UTC",
});

export function formatFechaHora(iso: string): string {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return iso;
  return formatoVentana.format(fecha);
}

export function formatVentana(inicio: string, fin: string): string {
  return `${formatFechaHora(inicio)} – ${formatFechaHora(fin)}`;
}

export function estadoBadgeClass(estado: OtEstado): string {
  switch (estado) {
    case "asignada":
    case "en_camino":
    case "en_ejecucion":
      return "bg-ff-primary-soft text-ff-primary";
    case "pendiente_conformidad":
      return "bg-[#FEF3C7] text-[#92400E]";
    case "finalizada":
      return "bg-[#DCFCE7] text-[#166534]";
    case "cancelada":
      return "bg-[#FEE2E2] text-[#991B1B]";
    default:
      return "bg-ff-surface-muted text-ff-text-muted";
  }
}

export function prioridadBadgeClass(prioridad: Prioridad): string {
  switch (prioridad) {
    case "critica":
      return "bg-[#FEE2E2] text-[#991B1B]";
    case "alta":
      return "bg-[#FEF3C7] text-[#92400E]";
    case "media":
      return "bg-ff-primary-soft text-ff-primary";
    default:
      return "bg-ff-surface-muted text-ff-text-muted";
  }
}
