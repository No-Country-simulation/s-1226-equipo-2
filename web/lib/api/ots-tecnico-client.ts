import type {
  ApiError,
  Conformidad,
  ConformidadRequest,
  Evidencia,
  HistorialEquipoParams,
  MisOtsParams,
  OTDetalle,
  OtEstado,
  PaginaHistorialEquipo,
  PaginaOTResumen,
  Perfil,
  TransicionRequest,
} from "./openapi-types.ts";

export const API_V1_BASE = "/api/v1";

export type {
  ApiError,
  Asignacion,
  ChecklistItem,
  ChecklistItemTipo,
  ChecklistRespuesta,
  ClienteRef,
  Conformidad,
  ConformidadRequest,
  ConformidadResultado,
  Ejecucion,
  EjecucionPatch,
  EquipoRef,
  Evidencia,
  HistorialEquipoItem,
  HistorialEquipoParams,
  HistorialEstado,
  LoginRequest,
  LoginResponse,
  Medicion,
  MisOtsParams,
  OTDetalle,
  OtCrearRequest,
  OTResumen,
  OtEstado,
  Pagina,
  PaginaHistorialEquipo,
  PaginaOTResumen,
  Perfil,
  Prioridad,
  Rol,
  SedeRef,
  SyncEstado,
  TipoServicioRef,
  TransicionCampoEvento,
  TransicionEvento,
  TransicionGestionEvento,
  TransicionPayload,
  TransicionRequest,
} from "./openapi-types.ts";
export {
  CHECKLIST_ITEM_TIPOS,
  CONFORMIDAD_RESULTADOS,
  OT_ESTADOS,
  PRIORIDADES,
  ROLES,
  SYNC_ESTADOS,
  TRANSICIONES_CAMPO,
  TRANSICIONES_CAMPO_REGLA,
  TRANSICIONES_GESTION,
  TRANSICION_EVENTOS,
  isOtEstado,
  isPrioridad,
  isTransicionCampoEvento,
  isTransicionEvento,
} from "./openapi-types.ts";

export type MisOtsQuery = MisOtsParams;
export type HistorialEquipoQuery = HistorialEquipoParams;
export type TransicionInput = Omit<TransicionRequest, "motivo"> & {
  motivo?: string | null;
};
export type ApiErrorBody = ApiError & {
  error?: string;
  message?: string;
};

export type FetchOptions = {
  headers?: Record<string, string>;
  signal?: AbortSignal;
};

export type TransicionOptions = FetchOptions & {
  idempotencyKey?: string;
};

export type PerfilRef = Perfil;

export class ApiHttpError extends Error {
  readonly status: number;
  readonly codigo: string;
  readonly estadoActual?: OtEstado;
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

export type SubirEvidenciaOptions = FetchOptions & {
  idempotencyKey?: string;
  capturadaEn?: string;
};

export async function subirEvidencia(
  ejecucionId: string,
  archivo: File | Blob,
  options: SubirEvidenciaOptions = {}
): Promise<Evidencia> {
  const path = buildPath(
    `/ejecuciones/${requireSegment(ejecucionId, "ejecucionId")}/evidencias`
  );
  if (!archivo || typeof archivo.size !== "number" || archivo.size <= 0) {
    throw new TypeError("archivo es requerido y no puede estar vacío.");
  }

  const idempotencyKey = options.idempotencyKey ?? generateIdempotencyKey();
  if (idempotencyKey.length < 8 || idempotencyKey.length > 128) {
    throw new TypeError("Idempotency-Key debe tener entre 8 y 128 caracteres.");
  }

  const formData = new FormData();
  const nombreArchivo = archivo instanceof File ? archivo.name : "evidencia.jpg";
  formData.append("archivo", archivo, nombreArchivo);
  formData.append("capturada_en", options.capturadaEn ?? new Date().toISOString());

  const response = await fetch(path, {
    method: "POST",
    credentials: "same-origin",
    signal: options.signal,
    headers: {
      Accept: "application/json",
      "Idempotency-Key": idempotencyKey,
      ...(options.headers ?? {}),
    },
    body: formData,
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

  return body as Evidencia;
}

export type RegistrarConformidadOptions = FetchOptions & {
  idempotencyKey?: string;
};

/**
 * POST /ejecuciones/{ejecucion_id}/conformidad (ConformidadRequest -> Conformidad, 201).
 * Registra un dato de conformidad: NO ejecuta transición de estado de la OT.
 */
export async function postConformidad(
  ejecucionId: string,
  input: ConformidadRequest,
  options: RegistrarConformidadOptions = {}
): Promise<Conformidad> {
  const path = buildPath(
    `/ejecuciones/${requireSegment(ejecucionId, "ejecucionId")}/conformidad`
  );
  if (!input || typeof input.resultado !== "string" || !input.resultado.trim()) {
    throw new TypeError("input.resultado es requerido.");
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
      resultado: input.resultado,
      ...(input.firmante_nombre !== undefined
        ? { firmante_nombre: input.firmante_nombre }
        : {}),
      ...(input.firmante_cargo !== undefined
        ? { firmante_cargo: input.firmante_cargo }
        : {}),
      ...(input.comentario !== undefined ? { comentario: input.comentario } : {}),
      ...(input.firma_base64 !== undefined
        ? { firma_base64: input.firma_base64 }
        : {}),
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

  return body as Conformidad;
}
