import "server-only";

import { redirect } from "next/navigation";
import { getSessionPerfil } from "@/lib/auth/session";
import { getCatalogosMock, listOtsMock } from "@/lib/api/ots";
import { CrearOtForm } from "./crear-ot-form";

async function fetchOts() {
  return listOtsMock();
}

const ESTADO_LABEL: Record<string, string> = {
  pendiente: "Pendiente",
  asignada: "Asignada",
  en_camino: "En camino",
  en_ejecucion: "En ejecución",
  pendiente_conformidad: "Pendiente conformidad",
  finalizada: "Finalizada",
  cancelada: "Cancelada",
  reprogramada: "Reprogramada",
};

const PRIORIDAD_CLASS: Record<string, string> = {
  critica: "bg-red-100 text-red-700",
  alta: "bg-orange-100 text-orange-700",
  media: "bg-amber-100 text-amber-800",
  baja: "bg-slate-100 text-slate-700",
};

function EstadoBadge({ estado }: { estado: string }) {
  return (
    <span className="inline-flex rounded-full bg-ff-surface-muted px-2 py-0.5 text-xs font-medium text-ff-text">
      {ESTADO_LABEL[estado] ?? estado}
    </span>
  );
}

function PrioridadBadge({ prioridad }: { prioridad: string }) {
  const cls = PRIORIDAD_CLASS[prioridad] ?? "bg-slate-100 text-slate-700";
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${cls}`}>
      {prioridad}
    </span>
  );
}

export async function OtsList() {
  const perfil = await getSessionPerfil();
  if (!perfil) redirect("/admin/login");
  if (perfil.rol !== "admin") redirect("/tecnico");

  const [items, catalogos] = await Promise.all([fetchOts(), Promise.resolve(getCatalogosMock())]);

  return (
    <section className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-ff-data text-xs uppercase tracking-widest text-ff-primary">Admin</p>
          <h1 className="text-2xl font-semibold text-ff-text">Órdenes de trabajo</h1>
          <p className="mt-1 text-sm text-ff-text-muted">
            Listado operativo. Seleccioná una OT para ver el detalle.
          </p>
        </div>
        <span className="rounded-lg border border-ff-border bg-ff-surface px-3 py-2 text-sm text-ff-text-muted">
          {items.length} OTs
        </span>
      </div>

      <CrearOtForm catalogos={catalogos} />

      <div className="overflow-hidden rounded-xl border border-ff-border bg-ff-surface">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-ff-border bg-ff-surface-muted text-xs uppercase tracking-wide text-ff-text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">Código</th>
                <th className="px-4 py-3 font-medium">Estado</th>
                <th className="px-4 py-3 font-medium">Prioridad</th>
                <th className="px-4 py-3 font-medium">Cliente / Sede</th>
                <th className="px-4 py-3 font-medium">Equipo</th>
                <th className="px-4 py-3 font-medium">Fecha</th>
                <th className="px-4 py-3 font-medium">Técnico</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ff-border">
              {items.length === 0 ? (
                <tr>
                  <td className="px-4 py-8 text-center text-ff-text-muted" colSpan={7}>
                    No hay órdenes de trabajo.
                  </td>
                </tr>
              ) : (
                items.map((ot) => (
                  <tr key={ot.id} className="hover:bg-ff-bg">
                    <td className="px-4 py-3">
                      <a
                        href={`/admin/ots/${ot.id}`}
                        className="font-ff-data text-sm font-medium text-ff-primary underline-offset-2 hover:underline"
                      >
                        {ot.codigo}
                      </a>
                      <div className="mt-0.5 max-w-[260px] truncate text-xs text-ff-text-muted">
                        {ot.tipo_servicio_nombre}
                      </div>
                    </td>
                    <td className="px-4 py-3"><EstadoBadge estado={ot.estado} /></td>
                    <td className="px-4 py-3"><PrioridadBadge prioridad={ot.prioridad} /></td>
                    <td className="px-4 py-3">
                      <div className="text-ff-text">{ot.cliente_nombre}</div>
                      <div className="text-xs text-ff-text-muted">{ot.sede_nombre}</div>
                    </td>
                    <td className="px-4 py-3 text-ff-text">{ot.equipo_nombre}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-ff-text">
                      <div>{ot.fecha}</div>
                      <div className="text-xs text-ff-text-muted">{ot.hora_inicio}–{ot.hora_fin}</div>
                    </td>
                    <td className="px-4 py-3 text-ff-text">
                      {ot.tecnico_nombre ?? <span className="text-ff-text-muted">Sin asignar</span>}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
