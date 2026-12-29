import Link from "next/link";
import {
  ArrowRight,
  MapPinCheckInside,
  PenLine,
  UserCheck,
  Wrench,
} from "lucide-react";

const WORKFLOW_STEPS = [
  {
    number: "01",
    title: "Asignación",
    description:
      "Admin crea la OT, define la ventana y asigna técnico sin solapamientos.",
    icon: UserCheck,
  },
  {
    number: "02",
    title: "Ejecución en campo",
    description:
      "Técnico registra checklist, mediciones y fotos, incluso sin conexión.",
    icon: Wrench,
  },
  {
    number: "03",
    title: "Conformidad",
    description:
      "Cliente firma en sitio y admin cierra la OT con historial completo.",
    icon: PenLine,
  },
] as const;

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-ff-bg font-ff-sans text-ff-text">
      {/* Header */}
      <header className="border-b border-ff-border bg-ff-surface">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-6 md:h-18 md:px-16">
          <Link
            href="/"
            className="flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ff-primary"
          >
            <span
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-ff-primary text-white"
              aria-hidden="true"
            >
              <MapPinCheckInside className="h-4.5 w-4.5" strokeWidth={2} />
            </span>
            <span className="text-base font-semibold tracking-tight text-ff-text">
              FieldFlow
            </span>
          </Link>

          <span className="rounded-md border border-ff-border bg-ff-surface-muted px-2.5 py-1 font-ff-data text-xs text-ff-text-muted md:hidden">
            /
          </span>
          <span className="hidden rounded-md border border-ff-border bg-ff-surface-muted px-2.5 py-1 font-ff-data text-xs text-ff-text-muted md:inline-flex">
            PWA · MVP
          </span>
        </div>
      </header>

      {/* Main */}
      <main className="flex flex-1 items-center">
        <div className="mx-auto w-full max-w-5xl px-6 py-6 md:px-16 md:py-10">
          {/* Intro */}
          <section className="max-w-170">
            <p className="font-ff-data text-[11px] font-medium uppercase tracking-[0.08em] text-ff-primary">
              Sistema de órdenes de trabajo
            </p>
            <h1 className="mt-2.5 text-[28px] font-bold leading-[1.15] tracking-tight text-ff-text md:text-[36px]">
              Gestión de órdenes de trabajo en campo
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-ff-text-muted md:text-base">
              Una sola aplicación para coordinar órdenes de servicio, ejecutar
              intervenciones en campo sin conexión y dejar evidencia con firma
              del cliente.
            </p>
          </section>

          {/* CTAs */}
          <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:gap-5 md:mt-7">
            <Link
              href="/login"
              className="flex h-12 w-full items-center justify-center rounded-lg bg-ff-primary px-6 text-sm font-medium text-white transition-colors hover:bg-ff-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ff-primary sm:w-50"
            >
              Iniciar sesión
            </Link>

            <Link
              href="/admin/login"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-ff-primary transition-colors hover:text-ff-primary/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ff-primary"
            >
              Soy administrador
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {/* Flujo operativo */}
          <section aria-labelledby="flujo-operativo-heading" className="mt-8 md:mt-10">
            <h2
              id="flujo-operativo-heading"
              className="font-ff-data text-[11px] font-medium uppercase tracking-[0.08em] text-ff-text-muted"
            >
              Flujo operativo
            </h2>

            <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-3 md:gap-5">
              {WORKFLOW_STEPS.map((step) => {
                const Icon = step.icon;
                return (
                  <article
                    key={step.number}
                    className="flex items-start gap-3 rounded-xl border border-ff-border bg-ff-surface p-4 md:h-full md:flex-col md:gap-0 md:p-5"
                  >
                    <div className="flex shrink-0 items-center justify-between md:w-full">
                      <span
                        className="flex h-9 w-9 items-center justify-center rounded-lg bg-ff-primary-soft text-ff-primary"
                        aria-hidden="true"
                      >
                        <Icon className="h-4 w-4" strokeWidth={2} />
                      </span>
                      <span className="hidden font-ff-data text-xs text-ff-text-muted md:inline">
                        {step.number}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1 md:mt-4">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold text-ff-text">
                          {step.title}
                        </h3>
                        <span className="font-ff-data text-xs text-ff-text-muted md:hidden">
                          {step.number}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-ff-text-muted md:text-[13px]">
                        {step.description}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-ff-border bg-ff-surface">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-1 px-6 py-3 font-ff-data text-[11px] text-ff-text-muted md:flex-row md:items-center md:justify-between md:px-16 md:py-4">
          <div className="flex items-center gap-2">
            <span
              className="h-1.5 w-1.5 shrink-0 rounded-full bg-ff-warning"
              aria-hidden="true"
            />
            <span>
              <strong className="font-medium text-ff-text">ENTORNO DEMO</strong>{" "}
              · API_MODE=mock · datos de seed.json
            </span>
          </div>
          <span className="md:hidden">MVP v0.1.0</span>
          <span className="hidden md:inline">FieldFlow PWA · v0.1.0</span>
        </div>
      </footer>
    </div>
  );
}