"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ApiHttpError,
  fetchMisOts,
  type MisOtsQuery,
  type OTResumen,
  type PaginaOTResumen,
} from "@/lib/api/ots-tecnico-client";
import { isOtEstado, type OtEstado } from "@/lib/api/openapi-types";
import {
  ESTADO_LABELS,
  ESTADO_OPTIONS,
  PRIORIDAD_LABELS,
  estadoBadgeClass,
  formatVentana,
  prioridadBadgeClass,
} from "@/lib/ots-ui";

type Props = { hoy: string };

const PAGE_SIZE = 20;

function describeError(error: unknown): { mensaje: string; sesionExpirada: boolean } {
  if (error instanceof ApiHttpError) {
    if (error.status === 401) {
      return { mensaje: "Tu sesión expiró. Volvé a iniciar sesión.", sesionExpirada: true };
    }
    if (error.status === 403) {
      return { mensaje: "No tenés permiso para consultar estas OTs.", sesionExpirada: false };
    }
    return { mensaje: error.message || "No se pudieron cargar tus OTs.", sesionExpirada: false };
  }
  return { mensaje: "Error de conexión. Intentá nuevamente.", sesionExpirada: false };
}

export function MisOtsScreen({ hoy }: Props) {
  const [desde, setDesde] = useState(hoy);
  const [hasta, setHasta] = useState(hoy);
  const [estado, setEstado] = useState<"" | OtEstado>("");
  const [aplicados, setAplicados] = useState<MisOtsQuery>({ desde: hoy, hasta: hoy });
  const [refreshKey, setRefreshKey] = useState(0);
  const [items, setItems] = useState<OTResumen[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [cargandoMas, setCargandoMas] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sesionExpirada, setSesionExpirada] = useState(false);
  const [validacion, setValidacion] = useState<string | null>(null);

  const solicitar = useCallback(
    (filtros: MisOtsQuery, pagina: number): Promise<PaginaOTResumen> =>
      fetchMisOts({ ...filtros, page: pagina, page_size: PAGE_SIZE }),
    []
  );

  const aplicarResultado = useCallback(
    (res: PaginaOTResumen, pagina: number, anexar: boolean) => {
      setItems((prev) => (anexar ? [...prev, ...res.items] : res.items));
      setTotal(res.total);
      setPage(pagina);
    },
    []
  );

  const registrarError = useCallback((e: unknown, anexar: boolean) => {
    const { mensaje, sesionExpirada: expirada } = describeError(e);
    setError(mensaje);
    setSesionExpirada(expirada);
    if (!anexar) setItems([]);
  }, []);

  useEffect(() => {
    let activo = true;
    void (async () => {
      try {
        const res = await solicitar(aplicados, 1);
        if (!activo) return;
        aplicarResultado(res, 1, false);
      } catch (e) {
        if (!activo) return;
        registrarError(e, false);
      } finally {
        if (activo) setLoading(false);
      }
    })();
    return () => {
      activo = false;
    };
  }, [aplicados, refreshKey, solicitar, aplicarResultado, registrarError]);

  const cargar = useCallback(
    async (filtros: MisOtsQuery, pagina: number, anexar: boolean) => {
      if (anexar) setCargandoMas(true);
      else setLoading(true);
      setError(null);
      setSesionExpirada(false);
      try {
        const res = await solicitar(filtros, pagina);
        aplicarResultado(res, pagina, anexar);
      } catch (e) {
        registrarError(e, anexar);
      } finally {
        setLoading(false);
        setCargandoMas(false);
      }
    },
    [solicitar, aplicarResultado, registrarError]
  );

  function onAplicar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (desde && hasta && desde > hasta) {
      setValidacion("La fecha «Desde» no puede ser posterior a «Hasta».");
      return;
    }
    setValidacion(null);
    setAplicados({
      ...(desde ? { desde } : {}),
      ...(hasta ? { hasta } : {}),
      ...(estado ? { estado } : {}),
    });
    setRefreshKey((k) => k + 1);
  }

  function onLimpiar() {
    setDesde("");
    setHasta("");
    setEstado("");
    setValidacion(null);
    setAplicados({});
  }

  function onHoy() {
    setDesde(hoy);
    setHasta(hoy);
    setEstado("");
    setValidacion(null);
    setAplicados({ desde: hoy, hasta: hoy });
  }

  function onReintentar() {
    void cargar(aplicados, 1, false);
  }

  function onCargarMas() {
    void cargar(aplicados, page + 1, true);
  }

  return (
    <section className="space-y-4">
      <div>
        <p className="font-ff-data text-xs uppercase tracking-widest text-ff-primary">Técnico</p>
        <h1 className="text-2xl font-semibold text-ff-text">Mis OTs</h1>
        <p className="mt-1 text-sm text-ff-text-muted">
          Órdenes asignadas a vos, con prioridad, estado y ventana de atención.
        </p>
      </div>

      <form onSubmit={onAplicar} className="space-y-3 rounded-xl border border-ff-border bg-ff-surface p-4">
        <div className="grid grid-cols-2 gap-3">
          <label className="block space-y-1">
            <span className="block text-xs font-semibold text-ff-text">Desde</span>
            <input
              type="date"
              value={desde}
              onChange={(e) => setDesde(e.target.value)}
              className="h-10 w-full rounded-lg border border-ff-border bg-white px-2 text-sm text-ff-text outline-none focus:border-ff-primary focus:ring-2 focus:ring-ff-primary/15"
            />
          </label>
          <label className="block space-y-1">
            <span className="block text-xs font-semibold text-ff-text">Hasta</span>
            <input
              type="date"
              value={hasta}
              onChange={(e) => setHasta(e.target.value)}
              className="h-10 w-full rounded-lg border border-ff-border bg-white px-2 text-sm text-ff-text outline-none focus:border-ff-primary focus:ring-2 focus:ring-ff-primary/15"
            />
          </label>
        </div>
        <label className="block space-y-1">
          <span className="block text-xs font-semibold text-ff-text">Estado</span>
          <select
            value={estado}
            onChange={(e) => setEstado(isOtEstado(e.target.value) ? e.target.value : "")}
            className="h-10 w-full rounded-lg border border-ff-border bg-white px-2 text-sm text-ff-text outline-none focus:border-ff-primary focus:ring-2 focus:ring-ff-primary/15"
          >
            <option value="">Todos los estados</option>
            {ESTADO_OPTIONS.map((op) => (
              <option key={op.value} value={op.value}>
                {op.label}
              </option>
            ))}
          </select>
        </label>
        {validacion ? (
          <p role="alert" className="text-xs text-ff-error">
            {validacion}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="submit"
            disabled={loading}
            className="h-10 rounded-lg bg-ff-primary px-4 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60"
          >
            Aplicar filtros
          </button>
          <button
            type="button"
            onClick={onHoy}
            className="h-10 rounded-lg border border-ff-border bg-ff-surface-muted px-3 text-sm text-ff-text hover:bg-ff-border/60"
          >
            Hoy
          </button>
          <button
            type="button"
            onClick={onLimpiar}
            className="h-10 rounded-lg border border-ff-border bg-white px-3 text-sm text-ff-text-muted hover:text-ff-text"
          >
            Limpiar
          </button>
        </div>
      </form>

      {loading ? (
        <div role="status" aria-live="polite" className="space-y-3">
          <p className="text-sm text-ff-text-muted">Cargando tus OTs...</p>
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-xl border border-ff-border bg-ff-surface p-4"
            >
              <div className="h-3 w-24 rounded bg-ff-surface-muted" />
              <div className="mt-3 h-4 w-2/3 rounded bg-ff-surface-muted" />
              <div className="mt-3 h-3 w-1/2 rounded bg-ff-surface-muted" />
            </div>
          ))}
        </div>
      ) : null}

      {!loading && error ? (
        <div
          role="alert"
          className="space-y-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#991B1B]"
        >
          <p>{error}</p>
          <div className="flex gap-2">
            {sesionExpirada ? (
              <a
                href="/login"
                className="inline-flex h-9 items-center rounded-lg bg-ff-primary px-3 text-xs font-semibold text-white"
              >
                Ir a iniciar sesión
              </a>
            ) : null}
            <button
              type="button"
              onClick={onReintentar}
              className="inline-flex h-9 items-center rounded-lg border border-[#FECACA] bg-white px-3 text-xs font-semibold text-[#991B1B]"
            >
              Reintentar
            </button>
          </div>
        </div>
      ) : null}

      {!loading && !error && items.length === 0 ? (
        <div className="space-y-2 rounded-xl border border-dashed border-ff-border bg-ff-surface p-6 text-center">
          <p className="text-sm font-semibold text-ff-text">No tenés OTs en este rango/estado</p>
          <p className="text-xs text-ff-text-muted">
            Solo se muestran las órdenes asignadas a vos. Probá ampliar las fechas o limpiar los filtros.
          </p>
          <button
            type="button"
            onClick={onLimpiar}
            className="mt-1 inline-flex h-9 items-center rounded-lg border border-ff-border bg-ff-surface-muted px-3 text-xs font-semibold text-ff-text"
          >
            Limpiar filtros
          </button>
        </div>
      ) : null}

      {!loading && !error && items.length > 0 ? (
        <div className="space-y-3" aria-label="Listado de Mis OTs">
          <p className="text-xs text-ff-text-muted">
            {items.length} de {total} {total === 1 ? "OT" : "OTs"}
          </p>
          {items.map((ot) => (
            <Link
              key={ot.id}
              href={`/tecnico/ots/${ot.id}`}
              className="block space-y-2 rounded-xl border border-ff-border bg-ff-surface p-4 hover:border-ff-primary/40"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="font-ff-data text-xs font-semibold text-ff-primary">
                  {ot.codigo}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${prioridadBadgeClass(ot.prioridad)}`}
                  >
                    {PRIORIDAD_LABELS[ot.prioridad]}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${estadoBadgeClass(ot.estado)}`}
                  >
                    {ESTADO_LABELS[ot.estado]}
                  </span>
                </div>
              </div>
              <div>
                <h2 className="text-sm font-semibold text-ff-text">{ot.tipo_servicio.nombre}</h2>
                <p className="text-xs text-ff-text-muted">{ot.equipo.nombre}</p>
              </div>
              <p className="text-xs text-ff-text-muted">
                {ot.cliente.nombre} · {ot.sede.nombre}
              </p>
              <p className="font-ff-data text-[11px] text-ff-text-muted">
                {formatVentana(ot.ventana_inicio, ot.ventana_fin)}
              </p>
              <span className="block text-xs font-semibold text-ff-primary">Ver detalle →</span>
            </Link>
          ))}
          {items.length < total ? (
            <button
              type="button"
              onClick={onCargarMas}
              disabled={cargandoMas}
              className="h-10 w-full rounded-lg border border-ff-border bg-ff-surface text-sm font-semibold text-ff-primary disabled:opacity-60"
            >
              {cargandoMas ? "Cargando..." : "Cargar más"}
            </button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
