const pasos = [
  {
    change: "feat-foundations",
    detalle: "health + adaptador mock (API_MODE=mock)",
  },
  { change: "feat-auth", detalle: "login técnico y admin, sesión por cookie" },
  {
    change: "feat-ots-tecnico",
    detalle: "Mis OTs, detalle e historial (T2, T3)",
  },
  {
    change: "feat-ejecucion-conformidad",
    detalle: "Ejecución y conformidad (T4, T5)",
  },
  { change: "feat-offline-sync", detalle: "panel de sincronización (T6)" },
  { change: "feat-admin-ots", detalle: "gestión y detalle admin (A2, A3)" },
];

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col justify-center gap-8 px-6 py-16">
      <div className="space-y-3">
        <p className="font-ff-data text-xs uppercase tracking-widest text-ff-primary">
          FieldFlow · entorno de desarrollo
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">
          Frontend listo, pantallas en desarrollo
        </h1>
        <p className="max-w-2xl text-ff-text-muted">
          Este proyecto es la PWA Next.js del MVP. La capa de datos trabaja con
          mocks mientras el backend Java se construye. Las pantallas se
          implementan en los changes de OpenSpec listados abajo.
        </p>
      </div>

      <section className="overflow-hidden rounded-xl border border-ff-border bg-ff-surface">
        <h2 className="border-b border-ff-border px-5 py-3 text-sm font-semibold">
          Changes para arrancar
        </h2>
        <ul className="divide-y divide-ff-border">
          {pasos.map(({ change, detalle }) => (
            <li
              key={change}
              className="flex flex-col gap-1 px-5 py-3 sm:flex-row sm:items-center sm:gap-4"
            >
              <code className="font-ff-data text-sm text-ff-primary">
                {change}
              </code>
              <span className="text-sm text-ff-text-muted">{detalle}</span>
            </li>
          ))}
        </ul>
      </section>

      <p className="font-ff-data text-xs text-ff-text-muted">
        Ver web/README.md para instalación y variables de entorno.
      </p>
    </main>
  );
}
