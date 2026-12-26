import {
  isOtEstado,
  isPrioridad,
  isTransicionCampoEvento,
  type Asignacion,
  type ChecklistItem,
  type ChecklistItemTipo,
  type ClienteRef,
  type Ejecucion,
  type EquipoRef,
  type HistorialEquipoItem,
  type HistorialEstado,
  type OTDetalle,
  type OTResumen,
  type OtEstado,
  type PaginaHistorialEquipo,
  type PaginaOTResumen,
  type Perfil,
  type Prioridad,
  type SedeRef,
  type TipoServicioRef,
  type TransicionCampoEvento,
} from "./openapi-types.ts";
import type { TransicionInput } from "./ots-tecnico-client.ts";
import { loadSeedData, type SeedData } from "./seed-loader.ts";

export type MockErrorBody = {
  codigo: string;
  error: string;
  mensaje: string;
  message: string;
  estado_actual?: OtEstado;
};

export type MockResult<T> =
  | { ok: true; data: T; status: number }
  | { ok: false; status: number; body: MockErrorBody };

export type MisOtsFiltros = {
  desde?: string | null;
  hasta?: string | null;
  estado?: string | null;
  page?: string | number | null;
  page_size?: string | number | null;
};

export type HistorialFiltros = {
  page?: string | number | null;
  page_size?: string | number | null;
};

type Raw = Record<string, unknown>;

const REGLA_TRANSICION_CAMPO: Partial<
  Record<TransicionCampoEvento, { desde: OtEstado; hacia: OtEstado }>
> = {
  iniciar_viaje: { desde: "asignada", hacia: "en_camino" },
  iniciar_trabajo: { desde: "en_camino", hacia: "en_ejecucion" },
  completar_trabajo: { desde: "en_ejecucion", hacia: "pendiente_conformidad" },
};

const estadoOverrides = new Map<string, OtEstado>();
const historialAgregado = new Map<string, HistorialEstado[]>();
const ejecucionesCreadas = new Map<string, Array<Record<string, unknown>>>();
const ejecucionCerradaOverrides = new Map<string, string>();
const idempotencia = new Map<
  string,
  { otId: string; firma: string; respuesta: OTDetalle }
>();

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function asNumber(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function asBool(value: unknown): boolean {
  return value === true;
}

function resolveFecha(fecha: string): string {
  if (fecha === "hoy") return new Date().toISOString().slice(0, 10);
  if (fecha === "ayer") {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() - 1);
    return d.toISOString().slice(0, 10);
  }
  return fecha;
}

function toIso(fecha: string, hora: string): string {
  return `${resolveFecha(fecha)}T${hora}:00.000Z`;
}

function errorBody(
  codigo: string,
  mensaje: string,
  estadoActual?: OtEstado
): MockErrorBody {
  return {
    codigo,
    error: codigo,
    mensaje,
    message: mensaje,
    ...(estadoActual ? { estado_actual: estadoActual } : {}),
  };
}

function err<T>(
  status: number,
  codigo: string,
  mensaje: string,
  estadoActual?: OtEstado
): MockResult<T> {
  return { ok: false, status, body: errorBody(codigo, mensaje, estadoActual) };
}

function perfilFromUser(user: Raw): Perfil | null {
  const p = (user.perfil ?? null) as Raw | null;
  if (!p || typeof p.id !== "string" || typeof p.nombre !== "string") return null;
  const rol = p.rol === "admin" || p.rol === "tecnico" ? p.rol : null;
  if (!rol) return null;
  return {
    id: p.id,
    nombre: p.nombre,
    rol,
    telefono: typeof p.telefono === "string" ? p.telefono : null,
  };
}

function mapaPerfiles(seed: SeedData): Map<string, Perfil> {
  const mapa = new Map<string, Perfil>();
  for (const u of seed.usuarios) {
    const perfil = perfilFromUser(u);
    if (perfil) mapa.set(perfil.id, perfil);
  }
  return mapa;
}

function estadoActual(otId: string, ot: Raw): OtEstado {
  const override = estadoOverrides.get(otId);
  if (override) return override;
  return isOtEstado(ot.estado) ? ot.estado : "pendiente";
}

function ventanaOt(ot: Raw): { inicio: string; fin: string } {
  return {
    inicio: toIso(asString(ot.fecha), asString(ot.hora_inicio)),
    fin: toIso(asString(ot.fecha), asString(ot.hora_fin)),
  };
}

function asignacionesActivas(seed: SeedData): Raw[] {
  return seed.asignaciones.filter((a) => a.activa === true);
}

function duenoPorOt(seed: SeedData): Map<string, string> {
  const mapa = new Map<string, string>();
  for (const a of asignacionesActivas(seed)) {
    if (a.es_dueno === true) {
      mapa.set(asString(a.ot_id), asString(a.tecnico_id));
    }
  }
  return mapa;
}

function asignadosPorOt(seed: SeedData): Map<string, Set<string>> {
  const mapa = new Map<string, Set<string>>();
  for (const a of asignacionesActivas(seed)) {
    const otId = asString(a.ot_id);
    const set = mapa.get(otId) ?? new Set<string>();
    set.add(asString(a.tecnico_id));
    mapa.set(otId, set);
  }
  return mapa;
}

function toCliente(seed: SeedData, id: string): ClienteRef {
  const c = seed.clientes.find((x) => asString(x.id) === id) ?? {};
  return {
    id,
    nombre: asString(c.nombre) || "—",
    contacto: typeof c.contacto === "string" ? c.contacto : null,
    telefono: typeof c.telefono === "string" ? c.telefono : null,
  };
}

function toSede(seed: SeedData, id: string): SedeRef {
  const s = seed.sedes.find((x) => asString(x.id) === id) ?? {};
  return {
    id,
    nombre: asString(s.nombre) || "—",
    direccion: asString(s.direccion),
    referencia: typeof s.referencia === "string" ? s.referencia : null,
    ciudad: asString(s.ciudad),
    zona_horaria: asString(s.zona_horaria) || "America/Bogota",
  };
}

function toEquipo(seed: SeedData, id: string): EquipoRef {
  const e = seed.equipos.find((x) => asString(x.id) === id) ?? {};
  return {
    id,
    nombre: asString(e.nombre) || "—",
    marca: typeof e.marca === "string" ? e.marca : null,
    modelo: typeof e.modelo === "string" ? e.modelo : null,
    numero_serie: typeof e.numero_serie === "string" ? e.numero_serie : null,
    criticidad: (isPrioridad(e.criticidad) ? e.criticidad : "media") as Prioridad,
  };
}

function toTipoServicio(seed: SeedData, id: string): TipoServicioRef {
  const t = seed.tipos_servicio.find((x) => asString(x.id) === id) ?? {};
  return {
    id,
    codigo: asString(t.codigo),
    nombre: asString(t.nombre) || "—",
    duracion_estimada_min: asNumber(t.duracion_estimada_min, 60),
    requiere_foto: asBool(t.requiere_foto),
    requiere_firma: asBool(t.requiere_firma),
  };
}

function toResumen(seed: SeedData, ot: Raw): OTResumen {
  const id = asString(ot.id);
  const ventana = ventanaOt(ot);
  return {
    id,
    codigo: asString(ot.codigo),
    estado: estadoActual(id, ot),
    prioridad: isPrioridad(ot.prioridad) ? ot.prioridad : "media",
    ventana_inicio: ventana.inicio,
    ventana_fin: ventana.fin,
    cliente: toCliente(seed, asString(ot.cliente_id)),
    sede: toSede(seed, asString(ot.sede_id)),
    equipo: toEquipo(seed, asString(ot.equipo_id)),
    tipo_servicio: toTipoServicio(seed, asString(ot.tipo_servicio_id)),
    sincronizado: true,
    sync_estado: "sincronizado",
  };
}

function historialOt(seed: SeedData, otId: string): HistorialEstado[] {
  const perfiles = mapaPerfiles(seed);
  const delSeed = seed.historial
    .filter((h) => asString(h.ot_id) === otId)
    .map((h): HistorialEstado => ({
      estado_anterior: isOtEstado(h.estado_anterior) ? h.estado_anterior : undefined,
      estado_nuevo: isOtEstado(h.estado_nuevo) ? h.estado_nuevo : "pendiente",
      evento: asString(h.evento),
      motivo: typeof h.motivo === "string" ? h.motivo : null,
      actor: perfiles.get(asString(h.actor_id)),
      ocurrido_en: asString(h.ocurrido_en),
    }));
  const agregado = historialAgregado.get(otId) ?? [];
  return [...delSeed, ...agregado].sort((a, b) =>
    a.ocurrido_en.localeCompare(b.ocurrido_en)
  );
}

function ultimaEjecucion(otId: string): Ejecucion | null {
  const delSeed = (seedEjecuciones(otId) ?? []) as Array<Record<string, unknown>>;
  const creadas = ejecucionesCreadas.get(otId) ?? [];
  const todas = [...delSeed, ...creadas];
  if (todas.length === 0) return null;
  todas.sort((a, b) => asNumber(b.numero_ejecucion, 0) - asNumber(a.numero_ejecucion, 0));
  const e = todas[0];
  const id = asString(e.id);
  return {
    ...e,
    cerrada_en: ejecucionCerradaOverrides.get(id) ?? (e.cerrada_en ?? null),
  } as Ejecucion;
}

function seedEjecuciones(otId: string): Raw[] | null {
  const seed = loadSeedData();
  const items = seed.ejecuciones.filter((e) => asString(e.ot_id) === otId);
  return items.length > 0 ? items : null;
}

function toDetalle(seed: SeedData, ot: Raw): OTDetalle {
  const id = asString(ot.id);
  const base = toResumen(seed, ot);
  const perfiles = mapaPerfiles(seed);
  const ventana = ventanaOt(ot);
  const asignaciones: Asignacion[] = asignacionesActivas(seed)
    .filter((a) => asString(a.ot_id) === id)
    .map((a) => {
      const tecnico = perfiles.get(asString(a.tecnico_id));
      return {
        id: asString(a.id),
        tecnico: tecnico ?? {
          id: asString(a.tecnico_id),
          nombre: "—",
          rol: "tecnico",
          telefono: null,
        },
        es_dueno: a.es_dueno === true,
        ventana_inicio: ventana.inicio,
        ventana_fin: ventana.fin,
      };
    });

  const plantilla = seed.checklist_plantillas.find(
    (p) => asString(p.tipo_servicio_id) === asString(ot.tipo_servicio_id)
  );
  const plantilla_checklist: ChecklistItem[] = Array.isArray(plantilla?.items)
    ? plantilla.items.map((item) => {
        const i = (item ?? {}) as Raw;
        return {
          id: asString(i.id),
          etiqueta: asString(i.etiqueta),
          tipo: asString(i.tipo) as ChecklistItemTipo,
        };
      })
    : [];

  const historial = historialOt(seed, id);

  return {
    ...base,
    descripcion: typeof ot.descripcion === "string" ? ot.descripcion : null,
    duracion_min: asNumber(ot.duracion_min, 60),
    asignaciones,
    plantilla_checklist,
    ultima_ejecucion: ultimaEjecucion(id),
    historial,
    estado_actualizado_en: historial[historial.length - 1]?.ocurrido_en,
  };
}

function parseFecha(value: string | null | undefined): string | null {
  if (value === undefined || value === null || value === "") return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return "inválida";
  const d = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value) {
    return "inválida";
  }
  return value;
}

function parsePagination(
  page: string | number | null | undefined,
  pageSize: string | number | null | undefined,
  defaultSize: number
): { page: number; page_size: number } | string {
  const rawPage = page === undefined || page === null || page === "" ? "1" : String(page);
  const rawSize =
    pageSize === undefined || pageSize === null || pageSize === ""
      ? String(defaultSize)
      : String(pageSize);

  if (!/^\d+$/.test(rawPage) || !/^\d+$/.test(rawSize)) {
    return "page y page_size deben ser enteros positivos.";
  }
  const p = Number(rawPage);
  const s = Number(rawSize);
  if (p < 1 || s < 1 || s > 100) {
    return "page debe ser >= 1 y page_size entre 1 y 100.";
  }
  return { page: p, page_size: s };
}

export function listarMisOtsMock(
  tecnicoId: string,
  filtros: MisOtsFiltros = {}
): MockResult<PaginaOTResumen> {
  const desde = parseFecha(filtros.desde);
  const hasta = parseFecha(filtros.hasta);
  if (desde === "inválida" || hasta === "inválida") {
    return err(400, "bad_request", "desde y hasta deben tener formato YYYY-MM-DD.");
  }
  if (filtros.estado && !isOtEstado(filtros.estado)) {
    return err(400, "bad_request", `estado='${filtros.estado}' no es válido.`);
  }
  const pagina = parsePagination(filtros.page, filtros.page_size, 20);
  if (typeof pagina === "string") {
    return err(400, "bad_request", pagina);
  }
  if (desde && hasta && desde > hasta) {
    return err(400, "bad_request", "desde no puede ser posterior a hasta.");
  }

  const seed = loadSeedData();
  const duenos = duenoPorOt(seed);
  const items = seed.ordenes_trabajo
    .filter((ot) => duenos.get(asString(ot.id)) === tecnicoId)
    .map((ot) => toResumen(seed, ot))
    .filter((ot) => {
      const dia = ot.ventana_inicio.slice(0, 10);
      if (desde && dia < desde) return false;
      if (hasta && dia > hasta) return false;
      if (filtros.estado && ot.estado !== filtros.estado) return false;
      return true;
    })
    .sort((a, b) => a.ventana_inicio.localeCompare(b.ventana_inicio));

  const inicio = (pagina.page - 1) * pagina.page_size;
  return {
    ok: true,
    status: 200,
    data: {
      items: items.slice(inicio, inicio + pagina.page_size),
      page: pagina.page,
      page_size: pagina.page_size,
      total: items.length,
    },
  };
}

export function obtenerOtMock(
  otId: string,
  perfil: Perfil
): MockResult<OTDetalle> {
  const seed = loadSeedData();
  const ot = seed.ordenes_trabajo.find((o) => asString(o.id) === otId);
  if (!ot) {
    return err(404, "no_encontrado", "OT no encontrada.");
  }
  if (perfil.rol === "tecnico") {
    const asignados = asignadosPorOt(seed).get(otId);
    if (!asignados?.has(perfil.id)) {
      return err(403, "prohibido", "No tenés acceso a esta OT.");
    }
  }
  return { ok: true, status: 200, data: toDetalle(seed, ot) };
}

export function historialEquipoMock(
  equipoId: string,
  filtros: HistorialFiltros = {}
): MockResult<PaginaHistorialEquipo> {
  const pagina = parsePagination(filtros.page, filtros.page_size, 10);
  if (typeof pagina === "string") {
    return err(400, "bad_request", pagina);
  }
  const seed = loadSeedData();
  const equipo = seed.equipos.find((e) => asString(e.id) === equipoId);
  if (!equipo) {
    return err(404, "no_encontrado", "Equipo no encontrado.");
  }

  const items: HistorialEquipoItem[] = [];
  for (const ot of seed.ordenes_trabajo) {
    if (asString(ot.equipo_id) !== equipoId) continue;
    for (const h of historialOt(seed, asString(ot.id))) {
      items.push({
        ot_id: asString(ot.id),
        codigo: asString(ot.codigo),
        estado: h.estado_nuevo,
        fecha: h.ocurrido_en,
        resumen: h.motivo ?? `Evento ${h.evento}`,
        ...(h.actor ? { tecnico: h.actor } : {}),
      });
    }
  }
  items.sort((a, b) => b.fecha.localeCompare(a.fecha));

  const inicio = (pagina.page - 1) * pagina.page_size;
  return {
    ok: true,
    status: 200,
    data: {
      items: items.slice(inicio, inicio + pagina.page_size),
      page: pagina.page,
      page_size: pagina.page_size,
      total: items.length,
    },
  };
}

function crearEjecucion(seed: SeedData, ot: Raw, tecnicoId: string): void {
  const otId = asString(ot.id);
  const anteriores = [...(seedEjecuciones(otId) ?? []), ...(ejecucionesCreadas.get(otId) ?? [])];
  const numero =
    anteriores.reduce((max, e) => Math.max(max, asNumber(e.numero_ejecucion, 0)), 0) + 1;
  const plantilla = seed.checklist_plantillas.find(
    (p) => asString(p.tipo_servicio_id) === asString(ot.tipo_servicio_id)
  );
  const checklist = Array.isArray(plantilla?.items)
    ? plantilla.items.map((raw) => {
        const item = (raw ?? {}) as Raw;
        return {
          id: asString(item.id),
          etiqueta: asString(item.etiqueta),
          tipo: asString(item.tipo),
          resultado: null,
          valor: null,
          observacion: null,
          completado: false,
        };
      })
    : [];
  const ejecucion: Raw = {
    id: `00000000-0000-0000-0000-${String(Date.now() + numero).slice(-12).padStart(12, "0")}`,
    ot_id: otId,
    tecnico_id: tecnicoId,
    numero_ejecucion: numero,
    iniciada_en: new Date().toISOString(),
    cerrada_en: null,
    notas: null,
    observaciones: null,
    checklist,
    mediciones: [],
    evidencias: [],
    conformidad: null,
  };
  ejecucionesCreadas.set(otId, [...(ejecucionesCreadas.get(otId) ?? []), ejecucion]);
}

function cerrarUltimaEjecucion(otId: string): void {
  const ultima = ultimaEjecucion(otId) as Raw | null;
  if (ultima && typeof ultima.id === "string" && !ultima.cerrada_en) {
    ejecucionCerradaOverrides.set(ultima.id, new Date().toISOString());
  }
}

export function transicionarOtMock(
  otId: string,
  perfil: Perfil,
  idempotencyKey: string | null,
  input: TransicionInput | null
): MockResult<OTDetalle> {
  if (
    typeof idempotencyKey !== "string" ||
    idempotencyKey.length < 8 ||
    idempotencyKey.length > 128
  ) {
    return err(400, "bad_request", "Idempotency-Key es obligatorio (8..128 caracteres).");
  }
  if (!input || typeof input !== "object") {
    return err(400, "bad_request", "Se espera un objeto JSON.");
  }
  if (typeof input.evento !== "string" || !input.evento.trim()) {
    return err(400, "bad_request", "evento es requerido.");
  }
  if (!isOtEstado(input.estado_esperado)) {
    return err(400, "bad_request", "estado_esperado es requerido y debe ser válido.");
  }

  const seed = loadSeedData();
  const ot = seed.ordenes_trabajo.find((o) => asString(o.id) === otId);
  if (!ot) {
    return err(404, "no_encontrado", "OT no encontrada.");
  }

  const dueno = duenoPorOt(seed).get(otId);
  if (perfil.rol !== "tecnico" || dueno !== perfil.id) {
    return err(403, "no_autorizado", "Solo el técnico dueño ejecuta eventos de campo.");
  }

  const firma = JSON.stringify({
    otId,
    evento: input.evento,
    estado_esperado: input.estado_esperado,
  });
  const previa = idempotencia.get(idempotencyKey);
  if (previa) {
    if (previa.otId !== otId || previa.firma !== firma) {
      return err(409, "idempotencia_conflicto", "Idempotency-Key ya usada con otro contenido.");
    }
    return { ok: true, status: 200, data: previa.respuesta };
  }

  const actual = estadoActual(otId, ot);
  if (input.estado_esperado !== actual) {
    return err(
      409,
      "estado_conflicto",
      `estado_esperado=${input.estado_esperado} no coincide con estado actual=${actual}`,
      actual
    );
  }

  if (!isTransicionCampoEvento(input.evento)) {
    return err(
      403,
      "no_autorizado",
      `El evento '${input.evento}' está reservado al admin.`
    );
  }
  const regla = REGLA_TRANSICION_CAMPO[input.evento];
  if (!regla || regla.desde !== actual) {
    return err(
      400,
      "transicion_invalida",
      `El evento '${input.evento}' no corresponde a la transición desde '${actual}'.`
    );
  }

  estadoOverrides.set(otId, regla.hacia);
  const nuevoRegistro: HistorialEstado = {
    estado_anterior: actual,
    estado_nuevo: regla.hacia,
    evento: input.evento,
    motivo: typeof input.motivo === "string" && input.motivo.trim() ? input.motivo.trim() : null,
    actor: perfil,
    ocurrido_en: new Date().toISOString(),
  };
  historialAgregado.set(otId, [...(historialAgregado.get(otId) ?? []), nuevoRegistro]);

  if (input.evento === "iniciar_trabajo") {
    crearEjecucion(seed, ot, perfil.id);
  } else if (input.evento === "completar_trabajo") {
    cerrarUltimaEjecucion(otId);
  }

  const actualizado = toDetalle(seed, ot);
  idempotencia.set(idempotencyKey, { otId, firma, respuesta: actualizado });
  return { ok: true, status: 200, data: actualizado };
}
