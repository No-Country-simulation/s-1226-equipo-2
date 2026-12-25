"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { esConflictoEstado, leerErrorApi, mensajeAmigableError } from "@/lib/api/errores";

type Tecnico = { id: string; nombre: string };

type Props = {
  otId: string;
  estado: string;
  ventanaInicio: string;
  ventanaFin: string;
  tecnicos: Tecnico[];
  asignacionTecnicoId: string | null;
  conformidadResultado: string | null;
};

type AccionDef = {
  evento: string;
  label: string;
  descripcion: string;
  motivo: "obligatorio" | "opcional" | "no";
  requiereVentana: boolean;
  requiereTecnico: boolean;
  destructiva: boolean;
};

function toLocalInput(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function accionesParaEstado(estado: string, conformidadResultado: string | null): AccionDef[] {
  const reprogramar: AccionDef = {
    evento: "reprogramar",
    label: "Reprogramar",
    descripcion: "Mueve la ventana a otra fecha/hora y deja la OT en reprogramada. Conserva la evidencia.",
    motivo: "obligatorio",
    requiereVentana: true,
    requiereTecnico: false,
    destructiva: false,
  };
  const cancelar: AccionDef = {
    evento: "cancelar",
    label: "Cancelar OT",
    descripcion: "Cierra asignación y ejecución abierta; conserva evidencia e historial.",
    motivo: "obligatorio",
    requiereVentana: false,
    requiereTecnico: false,
    destructiva: true,
  };
  const finalizarMotivo: "obligatorio" | "opcional" =
    conformidadResultado === "sin_firma" || conformidadResultado === "no_conforme" ? "obligatorio" : "opcional";

  switch (estado) {
    case "pendiente":
      return [reprogramar, cancelar];
    case "asignada":
      return [
        {
          evento: "mover_agenda",
          label: "Mover agenda",
          descripcion: "Cambia ventana y/o técnico sin cambiar el estado de la OT.",
          motivo: "no",
          requiereVentana: true,
          requiereTecnico: true,
          destructiva: false,
        },
        {
          evento: "quitar_ultimo_tecnico",
          label: "Quitar técnico",
          descripcion: "Desactiva la asignación activa y devuelve la OT a pendiente.",
          motivo: "obligatorio",
          requiereVentana: false,
          requiereTecnico: false,
          destructiva: true,
        },
        reprogramar,
        cancelar,
      ];
    case "reprogramada":
      return [
        {
          evento: "confirmar_agenda",
          label: "Confirmar agenda",
          descripcion: "Confirma técnico y ventana; la OT pasa a asignada.",
          motivo: "no",
          requiereVentana: true,
          requiereTecnico: true,
          destructiva: false,
        },
        cancelar,
      ];
    case "en_camino":
    case "en_ejecucion":
      return [reprogramar, cancelar];
    case "pendiente_conformidad":
      return [
        {
          evento: "finalizar",
          label: "Finalizar OT",
          descripcion: "Cierra la OT tras revisar la conformidad registrada.",
          motivo: finalizarMotivo,
          requiereVentana: false,
          requiereTecnico: false,
          destructiva: false,
        },
        {
          evento: "cierre_sin_firma",
          label: "Cierre sin firma",
          descripcion: "Requiere conformidad sin_firma y motivo obligatorio.",
          motivo: "obligatorio",
          requiereVentana: false,
          requiereTecnico: false,
          destructiva: true,
        },
        {
          evento: "rechazo_conformidad",
          label: "Rechazar conformidad",
          descripcion: "Requiere conformidad no_conforme y motivo; crea nueva ejecución.",
          motivo: "obligatorio",
          requiereVentana: false,
          requiereTecnico: false,
          destructiva: true,
        },
        reprogramar,
        cancelar,
      ];
    default:
      return [];
  }
}

export function AccionesGestionPanel({
  otId,
  estado,
  ventanaInicio,
  ventanaFin,
  tecnicos,
  asignacionTecnicoId,
  conformidadResultado,
}: Props) {
  const router = useRouter();
  const [confirmando, setConfirmando] = useState<string | null>(null);
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);
  const [motivo, setMotivo] = useState("");
  const [inicio, setInicio] = useState(toLocalInput(ventanaInicio));
  const [fin, setFin] = useState(toLocalInput(ventanaFin));
  const [tecnicoId, setTecnicoId] = useState(asignacionTecnicoId ?? "");

  const acciones = accionesParaEstado(estado, conformidadResultado);

  function seleccionar(accion: AccionDef) {
    setError(null);
    setOkMsg(null);
    setMotivo("");
    setInicio(toLocalInput(ventanaInicio));
    setFin(toLocalInput(ventanaFin));
    setTecnicoId(asignacionTecnicoId ?? "");
    setConfirmando(accion.destructiva ? accion.evento : null);
    if (!accion.destructiva) {
      void ejecutar(accion);
    }
  }

  async function ejecutar(accion: AccionDef) {
    setError(null);
    setOkMsg(null);
    if (accion.motivo !== "no" && !motivo.trim()) {
      setError("El motivo es obligatorio para esta acción.");
      return;
    }
    if (accion.requiereVentana && (!inicio || !fin)) {
      setError("Se requiere ventana de inicio y fin.");
      return;
    }
    if (accion.requiereTecnico && !tecnicoId) {
      setError("Se requiere seleccionar un técnico.");
      return;
    }

    setLoading(accion.evento);
    try {
      const payload: Record<string, string> = {};
      if (accion.requiereVentana) {
        payload.ventana_inicio = new Date(inicio).toISOString();
        payload.ventana_fin = new Date(fin).toISOString();
      }
      if (accion.requiereTecnico) {
        payload.tecnico_id = tecnicoId;
      }
      const body: Record<string, unknown> = {
        evento: accion.evento,
        estado_esperado: estado,
      };
      if (accion.motivo !== "no" && motivo.trim()) body.motivo = motivo.trim();
      if (Object.keys(payload).length > 0) body.payload = payload;

      const res = await fetch(`/api/v1/ots/${otId}/transiciones`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const apiErr = leerErrorApi(res.status, data, "No se pudo ejecutar la acción.");
        setError(mensajeAmigableError(apiErr));
        if (esConflictoEstado(apiErr)) {
          setConfirmando(null);
          setMotivo("");
          router.refresh();
        }
        return;
      }
      setOkMsg(`Acción '${accion.evento}' aplicada correctamente.`);
      setConfirmando(null);
      setMotivo("");
      router.refresh();
    } catch {
      setError("Error de conexión al ejecutar la acción.");
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="rounded-xl border border-ff-border bg-ff-surface p-4">
      <h2 className="text-sm font-semibold text-ff-text">Acciones de gestión</h2>
      <p className="mt-1 text-xs text-ff-text-muted">
        Estado actual: <span className="font-ff-data">{estado}</span>. Se envía <span className="font-ff-data">estado_esperado</span> para evitar cambios concurrentes.
      </p>

      {error ? <p role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
      {okMsg ? <p role="status" className="mt-3 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">{okMsg}</p> : null}

      {acciones.length === 0 ? (
        <p className="mt-3 text-sm text-ff-text-muted">No hay acciones de gestión disponibles para este estado.</p>
      ) : (
        <div className="mt-3 space-y-3">
          {acciones.map((accion) => {
            const activa = confirmando === accion.evento;
            return (
              <div key={accion.evento} className="rounded-lg border border-ff-border bg-ff-bg p-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-ff-text">{accion.label}</p>
                    <p className="text-xs text-ff-text-muted">{accion.descripcion}</p>
                  </div>
                  {!activa ? (
                    <button
                      type="button"
                      disabled={loading !== null}
                      onClick={() => seleccionar(accion)}
                      className={accion.destructiva
                        ? "rounded-lg border border-red-300 bg-red-50 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-100 disabled:opacity-70"
                        : "rounded-lg bg-ff-primary px-3 py-1.5 text-sm font-medium text-white hover:bg-ff-primary-hover disabled:opacity-70"}
                    >
                      {accion.label}
                    </button>
                  ) : null}
                </div>

                {activa ? (
                  <form
                    onSubmit={(e) => { e.preventDefault(); void ejecutar(accion); }}
                    className="mt-3 grid gap-3 md:grid-cols-2"
                  >
                    {accion.requiereTecnico ? (
                      <label className="block space-y-1 md:col-span-2">
                        <span className="text-xs font-medium text-ff-text">Técnico *</span>
                        <select value={tecnicoId} onChange={(e) => setTecnicoId(e.target.value)} className="h-10 w-full rounded-lg border border-ff-border bg-white px-3 text-sm text-ff-text">
                          <option value="">Seleccionar técnico</option>
                          {tecnicos.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
                        </select>
                      </label>
                    ) : null}

                    {accion.requiereVentana ? (
                      <>
                        <label className="block space-y-1">
                          <span className="text-xs font-medium text-ff-text">Ventana inicio *</span>
                          <input type="datetime-local" required value={inicio} onChange={(e) => setInicio(e.target.value)} className="h-10 w-full rounded-lg border border-ff-border bg-white px-3 text-sm text-ff-text" />
                        </label>
                        <label className="block space-y-1">
                          <span className="text-xs font-medium text-ff-text">Ventana fin *</span>
                          <input type="datetime-local" required value={fin} onChange={(e) => setFin(e.target.value)} className="h-10 w-full rounded-lg border border-ff-border bg-white px-3 text-sm text-ff-text" />
                        </label>
                      </>
                    ) : null}

                    {accion.motivo !== "no" ? (
                      <label className="block space-y-1 md:col-span-2">
                        <span className="text-xs font-medium text-ff-text">
                          Motivo {accion.motivo === "obligatorio" ? "*" : "(opcional)"}
                        </span>
                        <textarea
                          required={accion.motivo === "obligatorio"}
                          value={motivo}
                          onChange={(e) => setMotivo(e.target.value)}
                          rows={2}
                          className="w-full rounded-lg border border-ff-border bg-white px-3 py-2 text-sm text-ff-text"
                          placeholder="Describa el motivo de la acción"
                        />
                      </label>
                    ) : null}

                    <div className="md:col-span-2 flex items-center gap-2">
                      <button
                        type="submit"
                        disabled={loading !== null}
                        className="rounded-lg bg-ff-primary px-3 py-1.5 text-sm font-medium text-white hover:bg-ff-primary-hover disabled:opacity-70"
                      >
                        {loading === accion.evento ? "Aplicando..." : `Confirmar: ${accion.label}`}
                      </button>
                      <button
                        type="button"
                        onClick={() => { setConfirmando(null); setError(null); setMotivo(""); }}
                        className="rounded-lg border border-ff-border px-3 py-1.5 text-sm text-ff-text-muted hover:text-ff-text"
                      >
                        Cancelar
                      </button>
                    </div>
                  </form>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
