"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Tecnico = { id: string; nombre: string };

type Props = {
  otId: string;
  estado: string;
  ventanaInicio: string;
  ventanaFin: string;
  tecnicos: Tecnico[];
  asignacionActual: { tecnico_nombre: string } | null;
};

function toLocalInput(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function AsignarTecnicoPanel({
  otId,
  estado,
  ventanaInicio,
  ventanaFin,
  tecnicos,
  asignacionActual,
}: Props) {
  const router = useRouter();
  const [tecnicoId, setTecnicoId] = useState("");
  const [inicio, setInicio] = useState(toLocalInput(ventanaInicio));
  const [fin, setFin] = useState(toLocalInput(ventanaFin));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setOkMsg(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/v1/ots/${otId}/transiciones`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          evento: "asignar",
          estado_esperado: estado,
          payload: {
            tecnico_id: tecnicoId,
            ventana_inicio: new Date(inicio).toISOString(),
            ventana_fin: new Date(fin).toISOString(),
          },
        }),
      });
      const data = (await res.json().catch(() => null)) as { message?: string; error?: string } | null;
      if (!res.ok) {
        if (res.status === 409 && data?.error === "agenda_conflicto") {
          setError("Conflicto de agenda: " + (data?.message ?? "el técnico ya tiene una OT en esa ventana."));
        } else if (res.status === 409) {
          setError("Conflicto de estado: " + (data?.message ?? "estado_esperado no coincide."));
        } else {
          setError(data?.message ?? "No se pudo asignar el técnico.");
        }
        return;
      }
      setOkMsg("Técnico asignado correctamente.");
      setTecnicoId("");
      router.refresh();
    } catch {
      setError("Error de conexión al asignar el técnico.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-xl border border-ff-border bg-ff-surface p-4">
      <h2 className="text-sm font-semibold text-ff-text">Asignar técnico</h2>
      <p className="mt-1 text-xs text-ff-text-muted">
        Valida solapamiento de agenda por técnico y ventana (D11). Estado actual: <span className="font-ff-data">{estado}</span>.
      </p>
      {asignacionActual ? (
        <p className="mt-2 text-xs text-ff-text">Asignado actualmente a: <strong>{asignacionActual.tecnico_nombre}</strong></p>
      ) : null}

      <form onSubmit={onSubmit} className="mt-3 grid gap-3 md:grid-cols-2">
        <label className="block space-y-1 md:col-span-2">
          <span className="text-xs font-medium text-ff-text">Técnico *</span>
          <select
            required
            value={tecnicoId}
            onChange={(e) => setTecnicoId(e.target.value)}
            className="h-10 w-full rounded-lg border border-ff-border bg-white px-3 text-sm text-ff-text"
          >
            <option value="">Seleccionar técnico</option>
            {tecnicos.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
          </select>
        </label>

        <label className="block space-y-1">
          <span className="text-xs font-medium text-ff-text">Ventana inicio *</span>
          <input type="datetime-local" required value={inicio} onChange={(e) => setInicio(e.target.value)} className="h-10 w-full rounded-lg border border-ff-border bg-white px-3 text-sm text-ff-text" />
        </label>

        <label className="block space-y-1">
          <span className="text-xs font-medium text-ff-text">Ventana fin *</span>
          <input type="datetime-local" required value={fin} onChange={(e) => setFin(e.target.value)} className="h-10 w-full rounded-lg border border-ff-border bg-white px-3 text-sm text-ff-text" />
        </label>

        {error ? <p role="alert" className="md:col-span-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
        {okMsg ? <p role="status" className="md:col-span-2 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">{okMsg}</p> : null}

        <div className="md:col-span-2">
          <button type="submit" disabled={loading} className="rounded-lg bg-ff-primary px-4 py-2 text-sm font-medium text-white hover:bg-ff-primary-hover disabled:opacity-70">
            {loading ? "Asignando..." : "Asignar técnico"}
          </button>
        </div>
      </form>
    </div>
  );
}
