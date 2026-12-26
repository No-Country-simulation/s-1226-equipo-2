export type ApiErrorBody = {
  codigo?: string;
  error?: string;
  mensaje?: string;
  message?: string;
  estado_actual?: string;
};

export type ApiError = {
  status: number;
  codigo: string;
  mensaje: string;
  estado_actual?: string;
};

export function leerErrorApi(status: number, body: unknown, fallback: string): ApiError {
  const b = (body && typeof body === "object" ? body : {}) as ApiErrorBody;
  return {
    status,
    codigo: b.codigo ?? b.error ?? "error",
    mensaje: b.mensaje ?? b.message ?? fallback,
    estado_actual: b.estado_actual,
  };
}

export function esConflictoEstado(err: ApiError): boolean {
  return err.status === 409 && err.codigo === "estado_conflicto";
}

export function mensajeAmigableError(err: ApiError): string {
  if (esConflictoEstado(err)) {
    return `Conflicto de estado: la OT cambió${err.estado_actual ? ` a '${err.estado_actual}'` : ""}. La vista se actualizó; revisá el estado actual antes de reintentar.`;
  }
  if (err.status === 409 && err.codigo === "agenda_conflicto") {
    return `Conflicto de agenda: ${err.mensaje}`;
  }
  if (err.status === 409) {
    return `Conflicto (409): ${err.mensaje}`;
  }
  if (err.status === 400) {
    return `Validación: ${err.mensaje}`;
  }
  if (err.status === 403) {
    return `No autorizado: ${err.mensaje}`;
  }
  if (err.status === 401) {
    return `Sesión inválida: ${err.mensaje}`;
  }
  if (err.status === 404) {
    return `No encontrado: ${err.mensaje}`;
  }
  return err.mensaje;
}
