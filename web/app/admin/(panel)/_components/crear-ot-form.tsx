"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { CatalogosOT } from "@/lib/api/ots";

type Props = { catalogos: CatalogosOT };

const PRIORIDADES = [
  { value: "baja", label: "Baja" },
  { value: "media", label: "Media" },
  { value: "alta", label: "Alta" },
  { value: "critica", label: "Crítica" },
] as const;

function nowLocalInput(): string {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

function plusHoursLocalInput(hours: number): string {
  const d = new Date();
  d.setHours(d.getHours() + hours);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

export function CrearOtForm({ catalogos }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);

  const [clienteId, setClienteId] = useState("");
  const [sedeId, setSedeId] = useState("");
  const [equipoId, setEquipoId] = useState("");
  const [tipoServicioId, setTipoServicioId] = useState("");
  const [prioridad, setPrioridad] = useState("media");
  const [descripcion, setDescripcion] = useState("");
  const [duracionMin, setDuracionMin] = useState<string>("");
  const [inicio, setInicio] = useState(nowLocalInput());
  const [fin, setFin] = useState(plusHoursLocalInput(2));
  const [tecnicoId, setTecnicoId] = useState("");

  const sedes = useMemo(
    () => catalogos.sedes.filter((s) => s.cliente_id === clienteId),
    [catalogos.sedes, clienteId]
  );
  const equipos = useMemo(
    () => catalogos.equipos.filter((e) => e.sede_id === sedeId),
    [catalogos.equipos, sedeId]
  );

  function onClienteChange(value: string) {
    setClienteId(value);
    setSedeId("");
    setEquipoId("");
  }
  function onSedeChange(value: string) {
    setSedeId(value);
    setEquipoId("");
  }
  function onTipoChange(value: string) {
    setTipoServicioId(value);
    const t = catalogos.tipos_servicio.find((x) => x.id === value);
    if (t && !duracionMin) setDuracionMin(String(t.duracion_estimada_min));
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setOkMsg(null);
    setLoading(true);
    try {
      const body = {
        cliente_id: clienteId,
        sede_id: sedeId,
        equipo_id: equipoId,
        tipo_servicio_id: tipoServicioId,
        prioridad,
        descripcion: descripcion || null,
        duracion_min: duracionMin ? Number(duracionMin) : undefined,
        ventana_inicio: new Date(inicio).toISOString(),
        ventana_fin: new Date(fin).toISOString(),
        ...(tecnicoId ? { tecnico_id: tecnicoId } : {}),
      };
      const res = await fetch("/api/v1/ots", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json().catch(() => null)) as { message?: string; codigo?: string } | null;
      if (!res.ok) {
        setError(data?.message ?? "No se pudo crear la OT.");
        return;
      }
      setOkMsg(`OT ${data?.codigo ?? ""} creada.`);
      setOpen(false);
      setClienteId(""); setSedeId(""); setEquipoId(""); setTipoServicioId("");
      setDescripcion(""); setDuracionMin(""); setTecnicoId("");
      router.refresh();
    } catch {
      setError("Error de conexión al crear la OT.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-xl border border-ff-border bg-ff-surface">
      <div className="flex items-center justify-between gap-4 border-b border-ff-border px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold text-ff-text">Nueva orden de trabajo</h2>
          <p className="text-xs text-ff-text-muted">Crear OT (campos del contrato). Asignación opcional.</p>
        </div>
        <button
          type="button"
          onClick={() => { setOpen((v) => !v); setError(null); setOkMsg(null); }}
          className="rounded-lg bg-ff-primary px-3 py-2 text-sm font-medium text-white hover:bg-ff-primary-hover"
        >
          {open ? "Cerrar" : "Crear OT"}
        </button>
      </div>

      {okMsg ? <p className="px-4 pt-3 text-sm text-ff-success">{okMsg}</p> : null}

      {open ? (
        <form onSubmit={onSubmit} className="grid gap-4 p-4 md:grid-cols-2">
          <label className="block space-y-1">
            <span className="text-xs font-medium text-ff-text">Cliente *</span>
            <select required value={clienteId} onChange={(e) => onClienteChange(e.target.value)} className="h-10 w-full rounded-lg border border-ff-border bg-white px-3 text-sm text-ff-text">
              <option value="">Seleccionar cliente</option>
              {catalogos.clientes.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-ff-text">Sede *</span>
            <select required value={sedeId} onChange={(e) => onSedeChange(e.target.value)} disabled={!clienteId} className="h-10 w-full rounded-lg border border-ff-border bg-white px-3 text-sm text-ff-text disabled:bg-ff-surface-muted">
              <option value="">{clienteId ? "Seleccionar sede" : "Elegí un cliente primero"}</option>
              {sedes.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-ff-text">Equipo *</span>
            <select required value={equipoId} onChange={(e) => setEquipoId(e.target.value)} disabled={!sedeId} className="h-10 w-full rounded-lg border border-ff-border bg-white px-3 text-sm text-ff-text disabled:bg-ff-surface-muted">
              <option value="">{sedeId ? "Seleccionar equipo" : "Elegí una sede primero"}</option>
              {equipos.map((eq) => <option key={eq.id} value={eq.id}>{eq.nombre}</option>)}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-ff-text">Tipo de servicio *</span>
            <select required value={tipoServicioId} onChange={(e) => onTipoChange(e.target.value)} className="h-10 w-full rounded-lg border border-ff-border bg-white px-3 text-sm text-ff-text">
              <option value="">Seleccionar tipo</option>
              {catalogos.tipos_servicio.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-ff-text">Prioridad *</span>
            <select required value={prioridad} onChange={(e) => setPrioridad(e.target.value)} className="h-10 w-full rounded-lg border border-ff-border bg-white px-3 text-sm text-ff-text">
              {PRIORIDADES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-ff-text">Duración (min)</span>
            <input type="number" min={15} step={15} value={duracionMin} onChange={(e) => setDuracionMin(e.target.value)} placeholder="60" className="h-10 w-full rounded-lg border border-ff-border bg-white px-3 text-sm text-ff-text" />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-ff-text">Ventana inicio *</span>
            <input type="datetime-local" required value={inicio} onChange={(e) => setInicio(e.target.value)} className="h-10 w-full rounded-lg border border-ff-border bg-white px-3 text-sm text-ff-text" />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-ff-text">Ventana fin *</span>
            <input type="datetime-local" required value={fin} onChange={(e) => setFin(e.target.value)} className="h-10 w-full rounded-lg border border-ff-border bg-white px-3 text-sm text-ff-text" />
          </label>

          <label className="block space-y-1 md:col-span-2">
            <span className="text-xs font-medium text-ff-text">Descripción</span>
            <textarea value={descripcion} onChange={(e) => setDescripcion(e.target.value)} rows={3} className="w-full rounded-lg border border-ff-border bg-white px-3 py-2 text-sm text-ff-text" placeholder="Detalle del trabajo a realizar" />
          </label>

          {error ? <p role="alert" className="md:col-span-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}

          <div className="md:col-span-2 flex items-center gap-3">
            <button type="submit" disabled={loading} className="rounded-lg bg-ff-primary px-4 py-2 text-sm font-medium text-white hover:bg-ff-primary-hover disabled:opacity-70">
              {loading ? "Creando..." : "Crear OT"}
            </button>
            <span className="text-xs text-ff-text-muted">* Campos requeridos por contrato.</span>
          </div>
        </form>
      ) : null}
    </div>
  );
}
