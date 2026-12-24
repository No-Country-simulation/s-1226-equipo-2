import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionPerfil } from "@/lib/auth/session";
import { getCatalogosMock, getOtDetalleMock } from "@/lib/api/ots";
import { AsignarTecnicoPanel } from "./_components/asignar-tecnico-panel";

export default async function AdminOtDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const perfil = await getSessionPerfil();
  if (!perfil) redirect("/admin/login");
  if (perfil.rol !== "admin") redirect("/tecnico");

  const { id } = await params;
  const ot = getOtDetalleMock(id);
  if (!ot) {
    return (
      <section className="space-y-4">
        <Link href="/admin" className="text-sm text-ff-primary underline-offset-2 hover:underline">
          ← Volver al listado
        </Link>
        <div className="rounded-xl border border-ff-border bg-ff-surface p-6">
          <h1 className="text-xl font-semibold text-ff-text">OT no encontrada</h1>
          <p className="mt-1 text-sm text-ff-text-muted">No existe una OT con id <span className="font-ff-data">{id}</span>.</p>
        </div>
      </section>
    );
  }

  const catalogos = getCatalogosMock();

  return (
    <section className="space-y-4">
      <Link href="/admin" className="text-sm text-ff-primary underline-offset-2 hover:underline">
        ← Volver al listado
      </Link>

      <div className="rounded-xl border border-ff-border bg-ff-surface p-6">
        <p className="font-ff-data text-xs uppercase tracking-widest text-ff-primary">{ot.codigo}</p>
        <h1 className="mt-1 text-xl font-semibold text-ff-text">{ot.equipo_nombre}</h1>
        <p className="mt-1 text-sm text-ff-text-muted">{ot.cliente_nombre} · {ot.sede_nombre} · {ot.tipo_servicio_nombre}</p>
        <div className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
          <div><span className="text-xs uppercase text-ff-text-muted">Estado</span><p className="font-ff-data">{ot.estado}</p></div>
          <div><span className="text-xs uppercase text-ff-text-muted">Prioridad</span><p>{ot.prioridad}</p></div>
          <div><span className="text-xs uppercase text-ff-text-muted">Técnico asignado</span><p>{ot.asignacion?.tecnico_nombre ?? "Sin asignar"}</p></div>
        </div>
        {ot.descripcion ? <p className="mt-4 text-sm text-ff-text">{ot.descripcion}</p> : null}
      </div>

      <AsignarTecnicoPanel
        otId={ot.id}
        estado={ot.estado}
        ventanaInicio={ot.ventana_inicio}
        ventanaFin={ot.ventana_fin}
        tecnicos={catalogos.tecnicos}
        asignacionActual={ot.asignacion}
      />

      <div className="rounded-xl border border-ff-border bg-ff-surface p-4 text-xs text-ff-text-muted">
        Evidencia, conformidad/firma, historial y acciones de gestión se implementan en tareas 3.x.
      </div>
    </section>
  );
}
