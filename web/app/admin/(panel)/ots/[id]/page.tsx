import Link from "next/link";

export default async function AdminOtDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <section className="space-y-4">
      <Link href="/admin" className="text-sm text-ff-primary underline-offset-2 hover:underline">
        ← Volver al listado
      </Link>
      <div className="rounded-xl border border-ff-border bg-ff-surface p-6">
        <p className="font-ff-data text-xs uppercase tracking-widest text-ff-primary">OT</p>
        <h1 className="mt-1 text-xl font-semibold text-ff-text">Detalle de OT</h1>
        <p className="mt-2 text-sm text-ff-text-muted">
          Detalle/evidencia/acciones se implementan en tareas 3.x. ID: <span className="font-ff-data">{id}</span>
        </p>
      </div>
    </section>
  );
}
