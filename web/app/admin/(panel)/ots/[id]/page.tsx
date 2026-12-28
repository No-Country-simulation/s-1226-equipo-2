import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionPerfil } from "@/lib/auth/session";
import { getCatalogosMock, getEjecucionByOtMock, getHistorialOtMock, getOtDetalleMock } from "@/lib/api/ots";
import { AsignarTecnicoPanel } from "./_components/asignar-tecnico-panel";
import { AccionesGestionPanel } from "./_components/acciones-gestion-panel";

function fmtDateTime(value: string | null): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" });
}

function Section({ title, children, hint }: { title: string; children: React.ReactNode; hint?: string }) {
  return (
    <div className="rounded-xl border border-ff-border bg-ff-surface p-4">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="text-sm font-semibold text-ff-text">{title}</h2>
        {hint ? <span className="text-xs text-ff-text-muted">{hint}</span> : null}
      </div>
      {children}
    </div>
  );
}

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

  const [catalogos, historial, ejecucion] = await Promise.all([
    Promise.resolve(getCatalogosMock()),
    Promise.resolve(getHistorialOtMock(ot.id)),
    Promise.resolve(getEjecucionByOtMock(ot.id)),
  ]);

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
          <div><span className="text-xs uppercase text-ff-text-muted">Ventana</span><p>{fmtDateTime(ot.ventana_inicio)} – {fmtDateTime(ot.ventana_fin)}</p></div>
          <div><span className="text-xs uppercase text-ff-text-muted">Duración estimada</span><p>{ot.duracion_min} min</p></div>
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

      <Section title="Evidencia" hint={ejecucion ? `Ejecución #${ejecucion.numero_ejecucion} · ${ejecucion.tecnico_nombre}` : "Solo lectura"}>
        {!ejecucion ? (
          <p className="text-sm text-ff-text-muted">Sin ejecución registrada para esta OT.</p>
        ) : (
          <div className="space-y-4">
            <div className="grid gap-3 text-sm sm:grid-cols-2">
              <div><span className="text-xs uppercase text-ff-text-muted">Iniciada</span><p>{fmtDateTime(ejecucion.iniciada_en)}</p></div>
              <div><span className="text-xs uppercase text-ff-text-muted">Cerrada</span><p>{fmtDateTime(ejecucion.cerrada_en)}</p></div>
            </div>
            {ejecucion.notas ? <div><p className="text-xs uppercase text-ff-text-muted">Notas</p><p className="mt-1 text-sm text-ff-text whitespace-pre-wrap">{ejecucion.notas}</p></div> : null}
            {ejecucion.observaciones ? <div><p className="text-xs uppercase text-ff-text-muted">Observaciones</p><p className="mt-1 text-sm text-ff-text whitespace-pre-wrap">{ejecucion.observaciones}</p></div> : null}

            <div>
              <p className="text-xs uppercase text-ff-text-muted">Fotos / evidencias</p>
              {ejecucion.evidencias.length === 0 ? (
                <p className="mt-1 text-sm text-ff-text-muted">Sin fotos cargadas.</p>
              ) : (
                <ul className="mt-2 space-y-2">
                  {ejecucion.evidencias.map((ev) => (
                    <li key={ev.id} className="flex items-center justify-between gap-3 rounded-lg border border-ff-border bg-ff-bg px-3 py-2 text-sm">
                      <div className="min-w-0">
                        <p className="truncate text-ff-text">{ev.nombre_archivo ?? ev.url}</p>
                        <p className="text-xs text-ff-text-muted">{ev.mime_type ?? "archivo"}{ev.tamano_bytes ? ` · ${Math.round(ev.tamano_bytes / 1024)} KB` : ""} · {fmtDateTime(ev.capturada_en ?? ev.creada_en)}</p>
                      </div>
                      {ev.url ? <a className="shrink-0 text-xs text-ff-primary underline-offset-2 hover:underline" href={ev.url} target="_blank" rel="noreferrer">Ver</a> : null}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <p className="text-xs uppercase text-ff-text-muted">Checklist respondido</p>
              {ejecucion.checklist.length === 0 ? (
                <p className="mt-1 text-sm text-ff-text-muted">Sin checklist.</p>
              ) : (
                <div className="mt-2 overflow-x-auto">
                  <table className="min-w-full text-left text-sm">
                    <thead className="border-b border-ff-border text-xs uppercase tracking-wide text-ff-text-muted">
                      <tr>
                        <th className="py-2 pr-3 font-medium">Ítem</th>
                        <th className="py-2 pr-3 font-medium">Resultado</th>
                        <th className="py-2 pr-3 font-medium">Valor</th>
                        <th className="py-2 pr-3 font-medium">Obs.</th>
                        <th className="py-2 font-medium">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-ff-border">
                      {ejecucion.checklist.map((item) => (
                        <tr key={item.item_id}>
                          <td className="py-2 pr-3 text-ff-text">{item.etiqueta}</td>
                          <td className="py-2 pr-3 font-ff-data text-xs text-ff-text">{item.resultado ?? "—"}</td>
                          <td className="py-2 pr-3 text-ff-text">{item.valor === null ? "—" : String(item.valor)}</td>
                          <td className="py-2 pr-3 text-ff-text-muted">{item.observacion ?? "—"}</td>
                          <td className="py-2 text-ff-text">{item.completado ? "Completo" : "Pendiente"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {ejecucion.mediciones.length > 0 ? (
              <div>
                <p className="text-xs uppercase text-ff-text-muted">Mediciones</p>
                <ul className="mt-2 space-y-1 text-sm text-ff-text">
                  {ejecucion.mediciones.map((m, idx) => (
                    <li key={`${m.nombre}-${idx}`} className="font-ff-data text-xs">
                      {m.nombre}: {m.valor}{m.unidad ? ` ${m.unidad}` : ""}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        )}
      </Section>

      <Section title="Conformidad / Firma" hint="Solo lectura">
        {!ejecucion?.conformidad ? (
          <p className="text-sm text-ff-text-muted">Sin conformidad registrada.</p>
        ) : (
          <div className="grid gap-3 text-sm sm:grid-cols-2">
            <div><span className="text-xs uppercase text-ff-text-muted">Resultado</span><p className="font-ff-data">{ejecucion.conformidad.resultado}</p></div>
            <div><span className="text-xs uppercase text-ff-text-muted">Registrada</span><p>{fmtDateTime(ejecucion.conformidad.registrada_en)}</p></div>
            <div><span className="text-xs uppercase text-ff-text-muted">Firmante</span><p>{ejecucion.conformidad.firmante_nombre}</p></div>
            <div><span className="text-xs uppercase text-ff-text-muted">Cargo</span><p>{ejecucion.conformidad.firmante_cargo ?? "—"}</p></div>
            <div className="sm:col-span-2"><span className="text-xs uppercase text-ff-text-muted">Comentario</span><p className="mt-1 whitespace-pre-wrap text-ff-text">{ejecucion.conformidad.comentario ?? "—"}</p></div>
            <div className="sm:col-span-2">
              <span className="text-xs uppercase text-ff-text-muted">Firma</span>
              {ejecucion.conformidad.firma_url ? (
                <p className="mt-1 text-sm"><a className="text-ff-primary underline-offset-2 hover:underline" href={ejecucion.conformidad.firma_url} target="_blank" rel="noreferrer">Ver firma ({ejecucion.conformidad.firma_url})</a></p>
              ) : (
                <p className="mt-1 text-sm text-ff-text-muted">Sin archivo de firma (registro sin firma / no disponible).</p>
              )}
            </div>
          </div>
        )}
      </Section>

      <Section title="Historial" hint={`${historial.length} eventos`}>
        {historial.length === 0 ? (
          <p className="text-sm text-ff-text-muted">Sin historial registrado.</p>
        ) : (
          <ol className="space-y-3">
            {historial.map((h, idx) => (
              <li key={`${h.ocurrido_en}-${h.evento}-${idx}`} className="relative border-l border-ff-border pl-4">
                <span className="absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full bg-ff-primary" />
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  <span className="font-ff-data text-xs text-ff-primary">{h.evento}</span>
                  <span className="text-sm text-ff-text">{h.estado_anterior ?? "—"} → {h.estado_nuevo}</span>
                  <span className="text-xs text-ff-text-muted">{fmtDateTime(h.ocurrido_en)}</span>
                </div>
                <p className="mt-0.5 text-xs text-ff-text-muted">Actor: {h.actor_nombre}{h.motivo ? ` · Motivo: ${h.motivo}` : ""}</p>
              </li>
            ))}
          </ol>
        )}
      </Section>

      <AccionesGestionPanel
        otId={ot.id}
        estado={ot.estado}
        ventanaInicio={ot.ventana_inicio}
        ventanaFin={ot.ventana_fin}
        tecnicos={catalogos.tecnicos}
        asignacionTecnicoId={ot.asignacion?.tecnico_id ?? null}
        conformidadResultado={ejecucion?.conformidad?.resultado ?? null}
      />
    </section>
  );
}
