import "server-only";

import { getApiMode } from "@/lib/api/config";
import { loadSeedData } from "@/lib/api/seed-loader";

export type OtListItem = {
  id: string;
  codigo: string;
  estado: string;
  prioridad: string;
  descripcion: string;
  fecha: string;
  hora_inicio: string;
  hora_fin: string;
  cliente_nombre: string;
  sede_nombre: string;
  equipo_nombre: string;
  tipo_servicio_nombre: string;
  tecnico_nombre: string | null;
};

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function resolveFecha(fecha: string): string {
  if (fecha === "hoy") {
    return new Date().toISOString().slice(0, 10);
  }
  if (fecha === "ayer") {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.toISOString().slice(0, 10);
  }
  return fecha;
}

export function listOtsMock(): OtListItem[] {
  const seed = loadSeedData();
  const clientes = new Map(seed.clientes.map((c) => [asString(c.id), asString(c.nombre)]));
  const sedes = new Map(seed.sedes.map((s) => [asString(s.id), asString(s.nombre)]));
  const equipos = new Map(seed.equipos.map((e) => [asString(e.id), asString(e.nombre)]));
  const tipos = new Map(seed.tipos_servicio.map((t) => [asString(t.id), asString(t.nombre)]));
  const usuarios = new Map(seed.usuarios.map((u) => {
    const perfil = (u.perfil ?? {}) as Record<string, unknown>;
    return [asString(perfil.id), asString(perfil.nombre)];
  }));

  const ownerByOt = new Map<string, string>();
  for (const a of seed.asignaciones) {
    if (a.activa === true && a.es_dueno === true) {
      ownerByOt.set(asString(a.ot_id), asString(a.tecnico_id));
    }
  }

  return seed.ordenes_trabajo
    .map((ot) => {
      const tecnicoId = ownerByOt.get(asString(ot.id));
      return {
        id: asString(ot.id),
        codigo: asString(ot.codigo),
        estado: asString(ot.estado),
        prioridad: asString(ot.prioridad),
        descripcion: asString(ot.descripcion),
        fecha: resolveFecha(asString(ot.fecha)),
        hora_inicio: asString(ot.hora_inicio),
        hora_fin: asString(ot.hora_fin),
        cliente_nombre: clientes.get(asString(ot.cliente_id)) ?? "—",
        sede_nombre: sedes.get(asString(ot.sede_id)) ?? "—",
        equipo_nombre: equipos.get(asString(ot.equipo_id)) ?? "—",
        tipo_servicio_nombre: tipos.get(asString(ot.tipo_servicio_id)) ?? "—",
        tecnico_nombre: tecnicoId ? (usuarios.get(tecnicoId) ?? null) : null,
      } satisfies OtListItem;
    })
    .sort((a, b) => {
      const byDate = b.fecha.localeCompare(a.fecha);
      if (byDate !== 0) return byDate;
      return a.hora_inicio.localeCompare(b.hora_inicio);
    });
}

export function getOtsModeGuard(): { ok: true } | { ok: false; status: number; body: { error: string; message: string } } {
  if (getApiMode() === "remote") {
    return {
      ok: false,
      status: 501,
      body: {
        error: "remote_no_implementado",
        message: "API_MODE está en 'remote', pero GET /ots aún no está integrado con el backend Java en esta PWA.",
      },
    };
  }
  return { ok: true };
}
