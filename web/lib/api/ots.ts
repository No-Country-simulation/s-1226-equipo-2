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

export type OtDetalle = OtListItem & {
  duracion_min: number;
  ventana_inicio: string;
  ventana_fin: string;
  asignacion: { tecnico_id: string; tecnico_nombre: string; ventana_inicio: string; ventana_fin: string } | null;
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
  ventana_inicio: string;
  ventana_fin: string;
};

type StoredAsignacion = {
  ot_id: string;
  tecnico_id: string;
  ventana_inicio: string;
  ventana_fin: string;
  activa: boolean;
};

const createdOts: StoredOt[] = [];
const createdAsignaciones: StoredAsignacion[] = [];
const estadoOverrides = new Map<string, string>();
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

function toIsoFromSeed(fecha: string, hora: string): string {
  const day = resolveFecha(fecha);
  // Interpret as UTC for deterministic demo behavior.
  return `${day}T${hora}:00.000Z`;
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

function getOwnerByOt(seed: ReturnType<typeof loadSeedData>): Map<string, string> {
  const ownerByOt = new Map<string, string>();
  for (const a of seed.asignaciones) {
    if (a.activa === true && a.es_dueno === true) {
      ownerByOt.set(asString(a.ot_id), asString(a.tecnico_id));
    }
  }
  for (const a of createdAsignaciones) {
    if (a.activa) ownerByOt.set(a.ot_id, a.tecnico_id);
  }
  for (const ot of createdOts) {
    if (ot.tecnico_id && !ownerByOt.has(ot.id)) ownerByOt.set(ot.id, ot.tecnico_id);
  }
  return ownerByOt;
}

function seedOtToListItem(ot: Record<string, unknown>, seed: ReturnType<typeof loadSeedData>, ownerByOt: Map<string, string>): OtListItem {
  const { clientes, sedes, equipos, tipos, usuarios } = maps(seed);
  const id = asString(ot.id);
  const tecnicoId = ownerByOt.get(id);
  const estado = estadoOverrides.get(id) ?? asString(ot.estado);
  return {
    id,
    codigo: asString(ot.codigo),
    estado,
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
}

function createdOtToListItem(ot: StoredOt, seed: ReturnType<typeof loadSeedData>, ownerByOt: Map<string, string>): OtListItem {
  const { clientes, sedes, equipos, tipos, usuarios } = maps(seed);
  const tecnicoId = ownerByOt.get(ot.id) ?? ot.tecnico_id ?? undefined;
  const estado = estadoOverrides.get(ot.id) ?? ot.estado;
  return {
    id: ot.id,
    codigo: ot.codigo,
    estado,
    prioridad: ot.prioridad,
    descripcion: ot.descripcion ?? "",
    fecha: ot.fecha,
    hora_inicio: ot.hora_inicio,
    hora_fin: ot.hora_fin,
    cliente_nombre: clientes.get(ot.cliente_id) ?? "—",
    sede_nombre: sedes.get(ot.sede_id) ?? "—",
    equipo_nombre: equipos.get(ot.equipo_id) ?? "—",
    tipo_servicio_nombre: tipos.get(ot.tipo_servicio_id) ?? "—",
    tecnico_nombre: tecnicoId ? (usuarios.get(tecnicoId) ?? null) : null,
  };
}

export function listOtsMock(): OtListItem[] {
  const seed = loadSeedData();
  const ownerByOt = getOwnerByOt(seed);
  const seedItems = seed.ordenes_trabajo.map((ot) => seedOtToListItem(ot, seed, ownerByOt));
  const createdItems = createdOts.map((ot) => createdOtToListItem(ot, seed, ownerByOt));
  return [...createdItems, ...seedItems].sort((a, b) => {
    const byDate = b.fecha.localeCompare(a.fecha);
    if (byDate !== 0) return byDate;
    return a.hora_inicio.localeCompare(b.hora_inicio);
  });
}

export function getOtDetalleMock(id: string): OtDetalle | null {
  const seed = loadSeedData();
  const ownerByOt = getOwnerByOt(seed);
  const { usuarios } = maps(seed);

  const created = createdOts.find((o) => o.id === id);
  if (created) {
    const base = createdOtToListItem(created, seed, ownerByOt);
    const tecnicoId = ownerByOt.get(id) ?? created.tecnico_id;
    const asig = createdAsignaciones.find((a) => a.ot_id === id && a.activa) ?? (tecnicoId ? {
      ot_id: id,
      tecnico_id: tecnicoId,
      ventana_inicio: created.ventana_inicio,
      ventana_fin: created.ventana_fin,
      activa: true,
    } : null);
    return {
      ...base,
      duracion_min: created.duracion_min,
      ventana_inicio: created.ventana_inicio,
      ventana_fin: created.ventana_fin,
      asignacion: asig ? {
        tecnico_id: asig.tecnico_id,
        tecnico_nombre: usuarios.get(asig.tecnico_id) ?? "—",
        ventana_inicio: asig.ventana_inicio,
        ventana_fin: asig.ventana_fin,
      } : null,
    };
  }

  const ot = seed.ordenes_trabajo.find((o) => asString(o.id) === id);
  if (!ot) return null;
  const base = seedOtToListItem(ot, seed, ownerByOt);
  const tecnicoId = ownerByOt.get(id);
  const ventana_inicio = toIsoFromSeed(asString(ot.fecha), asString(ot.hora_inicio));
  const ventana_fin = toIsoFromSeed(asString(ot.fecha), asString(ot.hora_fin));
  const asig = createdAsignaciones.find((a) => a.ot_id === id && a.activa);
  return {
    ...base,
    duracion_min: asNumber(ot.duracion_min, 60),
    ventana_inicio: asig?.ventana_inicio ?? ventana_inicio,
    ventana_fin: asig?.ventana_fin ?? ventana_fin,
    asignacion: tecnicoId ? {
      tecnico_id: tecnicoId,
      tecnico_nombre: usuarios.get(tecnicoId) ?? "—",
      ventana_inicio: asig?.ventana_inicio ?? ventana_inicio,
      ventana_fin: asig?.ventana_fin ?? ventana_fin,
    } : null,
  };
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
    ventana_inicio: input.ventana_inicio,
    ventana_fin: input.ventana_fin,
  };
  createdOts.push(ot);
  if (tecnicoId) {
    createdAsignaciones.push({
      ot_id: id,
      tecnico_id: tecnicoId,
      ventana_inicio: input.ventana_inicio,
      ventana_fin: input.ventana_fin,
      activa: true,
    });
  }
  return { ok: true, ot };
}

function windowsOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  const aS = new Date(aStart).getTime();
  const aE = new Date(aEnd).getTime();
  const bS = new Date(bStart).getTime();
  const bE = new Date(bEnd).getTime();
  if ([aS, aE, bS, bE].some(Number.isNaN)) return false;
  return aS < bE && bS < aE;
}

function getActiveWindowForOt(seed: ReturnType<typeof loadSeedData>, otId: string): { inicio: string; fin: string } | null {
  const created = createdOts.find((o) => o.id === otId);
  if (created) return { inicio: created.ventana_inicio, fin: created.ventana_fin };
  const ot = seed.ordenes_trabajo.find((o) => asString(o.id) === otId);
  if (!ot) return null;
  return {
    inicio: toIsoFromSeed(asString(ot.fecha), asString(ot.hora_inicio)),
    fin: toIsoFromSeed(asString(ot.fecha), asString(ot.hora_fin)),
  };
}

export type TransicionarInput = {
  evento: string;
  estado_esperado: string;
  motivo?: string | null;
  payload?: {
    tecnico_id?: string;
    ventana_inicio?: string;
    ventana_fin?: string;
  };
};

export function transicionarOtMock(
  otId: string,
  input: TransicionarInput
): { ok: true; ot: OtDetalle } | { ok: false; status: number; error: string; message: string; estado_actual?: string } {
  const seed = loadSeedData();
  const detalle = getOtDetalleMock(otId);
  if (!detalle) {
    return { ok: false, status: 404, error: "no_encontrado", message: "OT no encontrada." };
  }

  if (!input.evento || !input.estado_esperado) {
    return { ok: false, status: 400, error: "bad_request", message: "evento y estado_esperado son requeridos." };
  }
  if (input.estado_esperado !== detalle.estado) {
    return {
      ok: false,
      status: 409,
      error: "estado_conflicto",
      message: `estado_esperado=${input.estado_esperado} no coincide con estado actual=${detalle.estado}`,
      estado_actual: detalle.estado,
    };
  }

  if (input.evento !== "asignar") {
    // 2.2 only implements assignment flow; other transitions land in 3.2.
    return { ok: false, status: 400, error: "transicion_no_implementada", message: `Evento '${input.evento}' no implementado en esta tarea.` };
  }

  const tecnicoId = input.payload?.tecnico_id;
  const ventanaInicio = input.payload?.ventana_inicio;
  const ventanaFin = input.payload?.ventana_fin;
  if (!tecnicoId || !ventanaInicio || !ventanaFin) {
    return { ok: false, status: 400, error: "bad_request", message: "Para asignar se requiere payload.tecnico_id, payload.ventana_inicio y payload.ventana_fin." };
  }
  const inicio = new Date(ventanaInicio);
  const fin = new Date(ventanaFin);
  if (Number.isNaN(inicio.getTime()) || Number.isNaN(fin.getTime()) || fin <= inicio) {
    return { ok: false, status: 400, error: "bad_request", message: "Ventana inválida: ventana_fin debe ser posterior a ventana_inicio." };
  }

  const tecnico = seed.usuarios.find((u) => {
    const p = (u.perfil ?? {}) as Record<string, unknown>;
    return asString(p.id) === tecnicoId && p.rol === "tecnico";
  });
  if (!tecnico) {
    return { ok: false, status: 400, error: "bad_request", message: "Técnico no válido." };
  }

  // Overlap validation: any other active OT assigned to same tecnico with overlapping window.
  const ownerByOt = getOwnerByOt(seed);
  const allOtIds = [
    ...seed.ordenes_trabajo.map((o) => asString(o.id)),
    ...createdOts.map((o) => o.id),
  ];
  for (const otherId of allOtIds) {
    if (otherId === otId) continue;
    const owner = ownerByOt.get(otherId);
    if (owner !== tecnicoId) continue;
    const otherEstado = estadoOverrides.get(otherId) ?? (
      createdOts.find((o) => o.id === otherId)?.estado ?? asString(seed.ordenes_trabajo.find((o) => asString(o.id) === otherId)?.estado)
    );
    if (["cancelada", "finalizada"].includes(otherEstado)) continue;
    const otherWindow = createdAsignaciones.find((a) => a.ot_id === otherId && a.activa)
      ?? (() => {
        const w = getActiveWindowForOt(seed, otherId);
        return w ? { ventana_inicio: w.inicio, ventana_fin: w.fin } : null;
      })();
    if (!otherWindow) continue;
    if (windowsOverlap(ventanaInicio, ventanaFin, otherWindow.ventana_inicio, otherWindow.ventana_fin)) {
      return {
        ok: false,
        status: 409,
        error: "agenda_conflicto",
        message: "El técnico ya tiene una OT en esa ventana.",
      };
    }
  }

  // Apply assignment (mock). Deactivate previous active assignment for this OT.
  for (const a of createdAsignaciones) {
    if (a.ot_id === otId && a.activa) a.activa = false;
  }
  createdAsignaciones.push({ ot_id: otId, tecnico_id: tecnicoId, ventana_inicio: ventanaInicio, ventana_fin: ventanaFin, activa: true });

  // Update state to asignada when assigning from pendiente/reprogramada/other allowed-by-contract states; keep simple.
  if (detalle.estado === "pendiente" || detalle.estado === "reprogramada") {
    estadoOverrides.set(otId, "asignada");
  } else if (detalle.estado === "asignada") {
    // reasignación/mover agenda-like effect not modeled here; keep asignada.
    estadoOverrides.set(otId, "asignada");
  } else {
    return { ok: false, status: 400, error: "transicion_invalida", message: `No se puede asignar una OT en estado '${detalle.estado}'.` };
  }

  // If it was a created OT, keep its denormalized fields in sync.
  const created = createdOts.find((o) => o.id === otId);
  if (created) {
    created.tecnico_id = tecnicoId;
    created.ventana_inicio = ventanaInicio;
    created.ventana_fin = ventanaFin;
    created.fecha = isoToDate(ventanaInicio);
    created.hora_inicio = isoToTime(ventanaInicio);
    created.hora_fin = isoToTime(ventanaFin);
    created.estado = estadoOverrides.get(otId) ?? created.estado;
  }

  const updated = getOtDetalleMock(otId);
  if (!updated) return { ok: false, status: 404, error: "no_encontrado", message: "OT no encontrada." };
  return { ok: true, ot: updated };
}

export type HistorialItem = {
  estado_anterior: string | null;
  estado_nuevo: string;
  evento: string;
  motivo: string | null;
  actor_nombre: string;
  ocurrido_en: string;
};

export type EvidenciaItem = {
  id: string;
  url: string;
  nombre_archivo: string | null;
  mime_type: string | null;
  tamano_bytes: number | null;
  capturada_en: string | null;
  creada_en: string | null;
};

export type ConformidadItem = {
  id: string;
  firmante_nombre: string;
  firmante_cargo: string | null;
  resultado: string;
  comentario: string | null;
  firma_url: string | null;
  registrada_en: string | null;
};

export type ChecklistItem = {
  item_id: string;
  etiqueta: string;
  tipo: string;
  resultado: string | null;
  valor: number | string | boolean | null;
  observacion: string | null;
  completado: boolean;
};

export type EjecucionDetalle = {
  id: string;
  ot_id: string;
  tecnico_nombre: string;
  numero_ejecucion: number;
  iniciada_en: string | null;
  cerrada_en: string | null;
  notas: string | null;
  observaciones: string | null;
  mediciones: Array<{ nombre: string; valor: string; unidad: string | null }>;
  checklist: ChecklistItem[];
  evidencias: EvidenciaItem[];
  conformidad: ConformidadItem | null;
};

export function getHistorialOtMock(otId: string): HistorialItem[] {
  const seed = loadSeedData();
  const { usuarios } = maps(seed);
  const items = seed.historial
    .filter((h) => asString(h.ot_id) === otId)
    .map((h) => ({
      estado_anterior: typeof h.estado_anterior === "string" ? h.estado_anterior : null,
      estado_nuevo: asString(h.estado_nuevo),
      evento: asString(h.evento),
      motivo: typeof h.motivo === "string" ? h.motivo : null,
      actor_nombre: usuarios.get(asString(h.actor_id)) ?? "—",
      ocurrido_en: asString(h.ocurrido_en),
    }));
  return items.sort((a, b) => a.ocurrido_en.localeCompare(b.ocurrido_en));
}

export function getEjecucionByOtMock(otId: string): EjecucionDetalle | null {
  const seed = loadSeedData();
  const { usuarios } = maps(seed);
  const ejecuciones = seed.ejecuciones
    .filter((e) => asString(e.ot_id) === otId)
    .sort((a, b) => asNumber(b.numero_ejecucion, 0) - asNumber(a.numero_ejecucion, 0));
  const e = ejecuciones[0] as Record<string, unknown> | undefined;
  if (!e) return null;

  const checklistRaw = Array.isArray(e.checklist) ? e.checklist : [];
  const checklist: ChecklistItem[] = checklistRaw.map((item) => {
    const i = (item ?? {}) as Record<string, unknown>;
    const valor = i.valor;
    return {
      item_id: asString(i.item_id),
      etiqueta: asString(i.etiqueta),
      tipo: asString(i.tipo),
      resultado: typeof i.resultado === "string" ? i.resultado : null,
      valor:
        typeof valor === "number" || typeof valor === "string" || typeof valor === "boolean"
          ? valor
          : null,
      observacion: typeof i.observacion === "string" ? i.observacion : null,
      completado: i.completado === true,
    };
  });

  const evidenciasRaw = Array.isArray(e.evidencias) ? e.evidencias : [];
  const evidencias: EvidenciaItem[] = evidenciasRaw.map((ev) => {
    const r = (ev ?? {}) as Record<string, unknown>;
    return {
      id: asString(r.id),
      url: asString(r.url),
      nombre_archivo: typeof r.nombre_archivo === "string" ? r.nombre_archivo : null,
      mime_type: typeof r.mime_type === "string" ? r.mime_type : null,
      tamano_bytes: typeof r.tamano_bytes === "number" ? r.tamano_bytes : null,
      capturada_en: typeof r.capturada_en === "string" ? r.capturada_en : null,
      creada_en: typeof r.creada_en === "string" ? r.creada_en : null,
    };
  });

  const confRaw = (e.conformidad ?? null) as Record<string, unknown> | null;
  const conformidad: ConformidadItem | null = confRaw
    ? {
        id: asString(confRaw.id),
        firmante_nombre: asString(confRaw.firmante_nombre),
        firmante_cargo: typeof confRaw.firmante_cargo === "string" ? confRaw.firmante_cargo : null,
        resultado: asString(confRaw.resultado),
        comentario: typeof confRaw.comentario === "string" ? confRaw.comentario : null,
        firma_url: typeof confRaw.firma_url === "string" ? confRaw.firma_url : null,
        registrada_en: typeof confRaw.registrada_en === "string" ? confRaw.registrada_en : null,
      }
    : null;

  const medicionesRaw = Array.isArray(e.mediciones) ? e.mediciones : [];
  const mediciones = medicionesRaw.map((m) => {
    const r = (m ?? {}) as Record<string, unknown>;
    return {
      nombre: asString(r.nombre),
      valor: String(r.valor ?? ""),
      unidad: typeof r.unidad === "string" ? r.unidad : null,
    };
  });

  return {
    id: asString(e.id),
    ot_id: asString(e.ot_id),
    tecnico_nombre: usuarios.get(asString(e.tecnico_id)) ?? "—",
    numero_ejecucion: asNumber(e.numero_ejecucion, 1),
    iniciada_en: typeof e.iniciada_en === "string" ? e.iniciada_en : null,
    cerrada_en: typeof e.cerrada_en === "string" ? e.cerrada_en : null,
    notas: typeof e.notas === "string" ? e.notas : null,
    observaciones: typeof e.observaciones === "string" ? e.observaciones : null,
    mediciones,
    checklist,
    evidencias,
    conformidad,
  };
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
