export const API_V1_BASE = "/api/v1";

export type MisOtsQuery = {
  desde?: string;
  hasta?: string;
  estado?: string;
  page?: number;
  page_size?: number;
};

export type HistorialEquipoQuery = {
  page?: number;
  page_size?: number;
};

export type TransicionInput = {
  evento: string;
  estado_esperado: string;
  motivo?: string | null;
  payload?: Record<string, unknown>;
};

export type ApiErrorBody = {
  codigo?: string;
  error?: string;
  mensaje?: string;
  message?: string;
  estado_actual?: string;
};

export type FetchOptions = {
  headers?: Record<string, string>;
  signal?: AbortSignal;
};

export type TransicionOptions = FetchOptions & {
  idempotencyKey?: string;
};

export type PerfilRef = {
  id: string;
  nombre: string;
  rol: "admin" | "tecnico";
  telefono: string | null;
};

export type ClienteRef = {
  id: string;
  nombre: string;
  contacto: string | null;
  telefono: string | null;
};

export type SedeRef = {
  id: string;
  nombre: string;
  direccion: string;
  referencia: string | null;
  ciudad: string;
  zona_horaria: string;
};

export type EquipoRef = {
  id: string;
  nombre: string;
  marca: string | null;
  modelo: string | null;
  numero_serie: string | null;
  criticidad: string;
};

export type TipoServicioRef = {
  id: string;
  codigo: string;
  nombre: string;
  duracion_estimada_min: number;
  requiere_foto: boolean;
  requiere_firma: boolean;
};

export type OTResumen = {
  id: string;
  codigo: string;
  estado: string;
  prioridad: string;
  ventana_inicio: string;
  ventana_fin: string;
  cliente: ClienteRef;
  sede: SedeRef;
  equipo: EquipoRef;
  tipo_servicio: TipoServicioRef;
  sincronizado?: boolean;
  sync_estado?: string;
};

export type Asignacion = {
  id: string;
  tecnico: PerfilRef;
  es_dueno: boolean;
  ventana_inicio: string;
  ventana_fin: string;
};

export type HistorialEstado = {
  estado_anterior?: string;
  estado_nuevo: string;
  evento: string;
  motivo?: string | null;
  actor?: PerfilRef;
  ocurrido_en: string;
};

export type OTDetalle = OTResumen & {
  descripcion: string | null;
  duracion_min?: number;
  asignaciones: Asignacion[];
  plantilla_checklist?: Array<{ id: string; etiqueta: string; tipo: string }>;
  ultima_ejecucion: unknown | null;
  historial: HistorialEstado[];
  estado_actualizado_en?: string;
};

export type PaginaOTResumen = {
  items: OTResumen[];
  page: number;
  page_size: number;
  total: number;
};

export type HistorialEquipoItem = {
  ot_id: string;
  codigo: string;
  estado: string;
  fecha: string;
  resumen: string;
  tecnico?: PerfilRef;
};

export type PaginaHistorialEquipo = {
  items: HistorialEquipoItem[];
  page: number;
  page_size: number;
  total: number;
};

export class ApiHttpError extends Error {
  readonly status: number;
  readonly codigo: string;
  readonly estadoActual?: string;
  readonly body: unknown;

  constructor(status: number, body: unknown) {
    const parsed = (body && typeof body === "object" ? body : {}) as ApiErrorBody;
    const mensaje = parsed.mensaje ?? parsed.message ?? `Error HTTP ${status}`;
    super(mensaje);
    this.name = "ApiHttpError";
    this.status = status;
    this.codigo = parsed.codigo ?? parsed.error ?? "http_error";
    this.estadoActual = parsed.estado_actual;
    this.body = body;
  }
}

export class ApiConflictError extends ApiHttpError {
  constructor(body: unknown) {
    super(409, body);
    this.name = "ApiConflictError";
  }
}

function buildPath(
  path: string,
  params?: Record<string, string | number | undefined | null>
): string {
  const url = new URL(`${API_V1_BASE}${path}`, "http://local.invalid");
  for (const [key, value] of Object.entries(params ?? {})) {
    if (value === undefined || value === null || value === "") continue;
    url.searchParams.set(key, String(value));
  }
  return `${url.pathname}${url.search}`;
}

function requireSegment(value: string, name: string): string {
  const trimmed = value.trim();
  if (!trimmed) {
    throw new TypeError(`${name} es requerido.`);
  }
  return encodeURIComponent(trimmed);
}

async function requestJson<T>(path: string, options: FetchOptions = {}): Promise<T> {
  const response = await fetch(path, {
    method: "GET",
    credentials: "same-origin",
    signal: options.signal,
    headers: {
      Accept: "application/json",
      ...(options.headers ?? {}),
    },
  });

  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (!response.ok) {
    if (response.status === 409) {
      throw new ApiConflictError(body);
    }
    throw new ApiHttpError(response.status, body);
  }

  return body as T;
}

export function generateIdempotencyKey(): string {
  const uuid = globalThis.crypto?.randomUUID?.();
  return uuid ?? `ots-${Date.now()}-${Math.random().toString(36).slice(2, 14)}`;
}

export async function fetchMisOts(
  query: MisOtsQuery = {},
  options: FetchOptions = {}
): Promise<PaginaOTResumen> {
  return requestJson<PaginaOTResumen>(buildPath("/me/ots", query), options);
}

export async function fetchOtDetalle(
  otId: string,
  options: FetchOptions = {}
): Promise<OTDetalle> {
  return requestJson<OTDetalle>(
    buildPath(`/ots/${requireSegment(otId, "otId")}`),
    options
  );
}

export async function fetchHistorialEquipo(
  equipoId: string,
  query: HistorialEquipoQuery = {},
  options: FetchOptions = {}
): Promise<PaginaHistorialEquipo> {
  return requestJson<PaginaHistorialEquipo>(
    buildPath(`/equipos/${requireSegment(equipoId, "equipoId")}/historial`, query),
    options
  );
}

export async function postTransicionOt(
  otId: string,
  input: TransicionInput,
  options: TransicionOptions = {}
): Promise<OTDetalle> {
  const path = buildPath(`/ots/${requireSegment(otId, "otId")}/transiciones`);
  if (!input || typeof input.evento !== "string" || !input.evento.trim()) {
    throw new TypeError("input.evento es requerido.");
  }
  if (
    !input ||
    typeof input.estado_esperado !== "string" ||
    !input.estado_esperado.trim()
  ) {
    throw new TypeError("input.estado_esperado es requerido.");
  }

  const idempotencyKey = options.idempotencyKey ?? generateIdempotencyKey();
  if (idempotencyKey.length < 8 || idempotencyKey.length > 128) {
    throw new TypeError("Idempotency-Key debe tener entre 8 y 128 caracteres.");
  }

  const response = await fetch(path, {
    method: "POST",
    credentials: "same-origin",
    signal: options.signal,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencyKey,
      ...(options.headers ?? {}),
    },
    body: JSON.stringify({
      evento: input.evento,
      estado_esperado: input.estado_esperado,
      ...(input.motivo !== undefined ? { motivo: input.motivo } : {}),
      ...(input.payload !== undefined ? { payload: input.payload } : {}),
    }),
  });

  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (!response.ok) {
    if (response.status === 409) {
      throw new ApiConflictError(body);
    }
    throw new ApiHttpError(response.status, body);
  }

  return body as OTDetalle;
}
