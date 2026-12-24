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

export type CatalogosOT = {
  clientes: Array<{ id: string; nombre: string }>;
  sedes: Array<{ id: string; cliente_id: string; nombre: string }>;
  equipos: Array<{ id: string; sede_id: string; nombre: string }>;
  tipos_servicio: Array<{ id: string; nombre: string; duracion_estimada_min: number }>;
  tecnicos: Array<{ id: string; nombre: string }>;
};

export type OtCrearInput = {
  cliente_id: string;
  sede_id: string;
  equipo_id: string;
  tipo_servicio_id: string;
  prioridad: string;
  descripcion?: string | null;
  duracion_min?: number;
  ventana_inicio: string;
  ventana_fin: string;
  tecnico_id?: string;
};

type StoredOt = {
  id: string;
  codigo: string;
  cliente_id: string;
  sede_id: string;
  equipo_id: string;
  tipo_servicio_id: string;
  prioridad: string;
  estado: string;
  descripcion: string | null;
  fecha: string;
  hora_inicio: string;
  hora_fin: string;
  duracion_min: number;
  tecnico_id: string | null;
};

const createdOts: StoredOt[] = [];
let createdSeq = 100;

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function asNumber(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function resolveFecha(fecha: string): string {
  if (fecha === "hoy") return new Date().toISOString().slice(0, 10);
  if (fecha === "ayer") {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.toISOString().slice(0, 10);
  }
  return fecha;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function isoToDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}

function isoToTime(iso: string): string {
  const d = new Date(iso);
  return `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}`;
}

function maps(seed: ReturnType<typeof loadSeedData>) {
  const clientes = new Map(seed.clientes.map((c) => [asString(c.id), asString(c.nombre)]));
  const sedes = new Map(seed.sedes.map((s) => [asString(s.id), asString(s.nombre)]));
  const equipos = new Map(seed.equipos.map((e) => [asString(e.id), asString(e.nombre)]));
  const tipos = new Map(seed.tipos_servicio.map((t) => [asString(t.id), asString(t.nombre)]));
  const usuarios = new Map(seed.usuarios.map((u) => {
    const perfil = (u.perfil ?? {}) as Record<string, unknown>;
    return [asString(perfil.id), asString(perfil.nombre)];
  }));
  return { clientes, sedes, equipos, tipos, usuarios };
}

export function listOtsMock(): OtListItem[] {
  const seed = loadSeedData();
  const { clientes, sedes, equipos, tipos, usuarios } = maps(seed);

  const ownerByOt = new Map<string, string>();
  for (const a of seed.asignaciones) {
    if (a.activa === true && a.es_dueno === true) {
      ownerByOt.set(asString(a.ot_id), asString(a.tecnico_id));
    }
  }
  for (const ot of createdOts) {
    if (ot.tecnico_id) ownerByOt.set(ot.id, ot.tecnico_id);
  }

  const seedItems: OtListItem[] = seed.ordenes_trabajo.map((ot) => {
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
    };
  });

  const createdItems: OtListItem[] = createdOts.map((ot) => ({
    id: ot.id,
    codigo: ot.codigo,
    estado: ot.estado,
    prioridad: ot.prioridad,
    descripcion: ot.descripcion ?? "",
    fecha: ot.fecha,
    hora_inicio: ot.hora_inicio,
    hora_fin: ot.hora_fin,
    cliente_nombre: clientes.get(ot.cliente_id) ?? "—",
    sede_nombre: sedes.get(ot.sede_id) ?? "—",
    equipo_nombre: equipos.get(ot.equipo_id) ?? "—",
    tipo_servicio_nombre: tipos.get(ot.tipo_servicio_id) ?? "—",
    tecnico_nombre: ot.tecnico_id ? (usuarios.get(ot.tecnico_id) ?? null) : null,
  }));

  return [...createdItems, ...seedItems].sort((a, b) => {
    const byDate = b.fecha.localeCompare(a.fecha);
    if (byDate !== 0) return byDate;
    return a.hora_inicio.localeCompare(b.hora_inicio);
  });
}

export function getCatalogosMock(): CatalogosOT {
  const seed = loadSeedData();
  return {
    clientes: seed.clientes.map((c) => ({ id: asString(c.id), nombre: asString(c.nombre) })),
    sedes: seed.sedes.map((s) => ({
      id: asString(s.id),
      cliente_id: asString(s.cliente_id),
      nombre: asString(s.nombre),
    })),
    equipos: seed.equipos.map((e) => ({
      id: asString(e.id),
      sede_id: asString(e.sede_id),
      nombre: asString(e.nombre),
    })),
    tipos_servicio: seed.tipos_servicio.map((t) => ({
      id: asString(t.id),
      nombre: asString(t.nombre),
      duracion_estimada_min: asNumber(t.duracion_estimada_min, 60),
    })),
    tecnicos: seed.usuarios
      .map((u) => (u.perfil ?? {}) as Record<string, unknown>)
      .filter((p) => p.rol === "tecnico")
      .map((p) => ({ id: asString(p.id), nombre: asString(p.nombre) })),
  };
}

const PRIORIDADES = new Set(["baja", "media", "alta", "critica"]);

export function createOtMock(input: OtCrearInput): { ok: true; ot: StoredOt } | { ok: false; status: number; error: string; message: string } {
  const required: Array<keyof OtCrearInput> = [
    "cliente_id",
    "sede_id",
    "equipo_id",
    "tipo_servicio_id",
    "prioridad",
    "ventana_inicio",
    "ventana_fin",
  ];
  for (const k of required) {
    const v = input[k];
    if (typeof v !== "string" || !v.trim()) {
      return { ok: false, status: 400, error: "bad_request", message: `Campo requerido: ${k}` };
    }
  }
  if (!PRIORIDADES.has(input.prioridad)) {
    return { ok: false, status: 400, error: "bad_request", message: "Prioridad inválida." };
  }
  const inicio = new Date(input.ventana_inicio);
  const fin = new Date(input.ventana_fin);
  if (Number.isNaN(inicio.getTime()) || Number.isNaN(fin.getTime()) || fin <= inicio) {
    return { ok: false, status: 400, error: "bad_request", message: "Ventana inválida: ventana_fin debe ser posterior a ventana_inicio." };
  }

  const seed = loadSeedData();
  const cliente = seed.clientes.find((c) => asString(c.id) === input.cliente_id);
  const sede = seed.sedes.find((s) => asString(s.id) === input.sede_id);
  const equipo = seed.equipos.find((e) => asString(e.id) === input.equipo_id);
  const tipo = seed.tipos_servicio.find((t) => asString(t.id) === input.tipo_servicio_id);
  if (!cliente || !sede || !equipo || !tipo) {
    return { ok: false, status: 400, error: "bad_request", message: "Cliente/sede/equipo/tipo no existe." };
  }
  if (asString(sede.cliente_id) !== input.cliente_id) {
    return { ok: false, status: 400, error: "bad_request", message: "La sede no pertenece al cliente." };
  }
  if (asString(equipo.sede_id) !== input.sede_id) {
    return { ok: false, status: 400, error: "bad_request", message: "El equipo no pertenece a la sede." };
  }

  let tecnicoId: string | null = null;
  if (input.tecnico_id) {
    const tecnico = seed.usuarios.find((u) => {
      const p = (u.perfil ?? {}) as Record<string, unknown>;
      return asString(p.id) === input.tecnico_id && p.rol === "tecnico";
    });
    if (!tecnico) {
      return { ok: false, status: 400, error: "bad_request", message: "Técnico no válido." };
    }
    tecnicoId = input.tecnico_id;
  }

  createdSeq += 1;
  const now = new Date();
  const id = `00000000-0000-0000-0000-${String(now.getTime()).slice(-12).padStart(12, "0")}`;
  const codigo = `OT-${now.getUTCFullYear()}-${String(createdSeq).padStart(4, "0")}`;
  const dur = typeof input.duracion_min === "number" && Number.isFinite(input.duracion_min) && input.duracion_min >= 15
    ? Math.round(input.duracion_min)
    : asNumber(tipo.duracion_estimada_min, 60);

  const ot: StoredOt = {
    id,
    codigo,
    cliente_id: input.cliente_id,
    sede_id: input.sede_id,
    equipo_id: input.equipo_id,
    tipo_servicio_id: input.tipo_servicio_id,
    prioridad: input.prioridad,
    estado: tecnicoId ? "asignada" : "pendiente",
    descripcion: input.descripcion?.trim() || null,
    fecha: isoToDate(input.ventana_inicio),
    hora_inicio: isoToTime(input.ventana_inicio),
    hora_fin: isoToTime(input.ventana_fin),
    duracion_min: dur,
    tecnico_id: tecnicoId,
  };
  createdOts.push(ot);
  return { ok: true, ot };
}

export function getOtsModeGuard(): { ok: true } | { ok: false; status: number; body: { error: string; message: string } } {
  if (getApiMode() === "remote") {
    return {
      ok: false,
      status: 501,
      body: {
        error: "remote_no_implementado",
        message: "API_MODE está en 'remote', pero /ots aún no está integrado con el backend Java en esta PWA.",
      },
    };
  }
  return { ok: true };
}
