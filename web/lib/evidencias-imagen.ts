import { ApiHttpError } from "./api/ots-tecnico-client.ts";

const EXT_IMAGEN_RE = /\.(jpe?g|png|webp|gif|heic|heif|bmp|avif)$/i;

export const MENSAJE_SIN_EJECUCION =
  "No hay una ejecución activa registrada (falta ejecucion.id): la foto no se envió al servidor. Cuando la ejecución esté disponible, tocá Reintentar.";

export function normalizarMimeType(type: string | null | undefined): string {
  return (type ?? "").trim().toLowerCase();
}

export function normalizarEjecucionId(
  ejecucionId: string | null | undefined
): string | null {
  const id = (ejecucionId ?? "").trim();
  return id.length > 0 ? id : null;
}

export function esArchivoImagen(archivo: {
  type?: string | null;
  name?: string | null;
}): boolean {
  const mime = normalizarMimeType(archivo.type);
  if (mime) return mime.startsWith("image/");
  return EXT_IMAGEN_RE.test(archivo.name ?? "");
}

export type ValidacionArchivoEvidencia =
  | { ok: true }
  | { ok: false; motivo: "vacio" | "tipo_no_imagen"; mensaje: string };

export function validarArchivoEvidencia(archivo: {
  name?: string | null;
  type?: string | null;
  size?: number | null;
}): ValidacionArchivoEvidencia {
  const nombre = archivo.name?.trim() || "archivo sin nombre";
  const size = archivo.size;
  if (typeof size !== "number" || !Number.isFinite(size) || size <= 0) {
    return {
      ok: false,
      motivo: "vacio",
      mensaje: `El archivo «${nombre}» está vacío (0 bytes) y no se puede subir como evidencia.`,
    };
  }

  if (!esArchivoImagen(archivo)) {
    const mime = normalizarMimeType(archivo.type);
    return {
      ok: false,
      motivo: "tipo_no_imagen",
      mensaje: mime
        ? `El archivo «${nombre}» no es una imagen (tipo ${mime}). Elegí un archivo de imagen (JPG, PNG, WEBP, etc.).`
        : `El archivo «${nombre}» no tiene un tipo de imagen reconocido (sin extensión ni MIME de imagen). Elegí un archivo de imagen (JPG, PNG, WEBP, etc.).`,
    };
  }

  return { ok: true };
}

const RED_TYPE_ERROR_RE =
  /failed to fetch|networkerror|fetch failed|load failed|network request failed/i;

export function mensajeErrorSubida(error: unknown): string {
  if (error instanceof ApiHttpError) {
    return (
      error.message?.trim() ||
      `Error HTTP ${error.status} al registrar la evidencia.`
    );
  }
  if (error instanceof Error) {
    if (error instanceof TypeError && RED_TYPE_ERROR_RE.test(error.message)) {
      return "No se pudo conectar con el servidor para subir la foto. Revisá tu conexión y tocá Reintentar.";
    }
    if (error.message?.trim()) return error.message;
  }
  return "No se pudo registrar la evidencia. Tocá Reintentar.";
}
