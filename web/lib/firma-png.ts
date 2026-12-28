export const PNG_MIME_TYPE = "image/png";

export const PNG_SIGNATURE_BYTES = [
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
] as const;

export function tieneFirmaPngHeader(bytes: Uint8Array): boolean {
  if (bytes.length < PNG_SIGNATURE_BYTES.length) return false;
  return PNG_SIGNATURE_BYTES.every((byte, index) => bytes[index] === byte);
}

/** Convierte un Blob PNG a base64 sin prefijo data URL, en memoria. */
export async function blobABase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binario = "";
  const bloque = 0x8000;
  for (let i = 0; i < bytes.length; i += bloque) {
    binario += String.fromCharCode(...bytes.subarray(i, i + bloque));
  }
  return globalThis.btoa(binario);
}

/** Exporta el canvas a un Blob PNG en memoria (sin canvas re-codificado distinto de PNG). */
export function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob || blob.size === 0) {
          reject(new Error("No se pudo generar el PNG de la firma desde el canvas."));
          return;
        }
        resolve(blob);
      },
      PNG_MIME_TYPE
    );
  });
}

export type FirmaPngGenerada = {
  blob: Blob;
  base64: string;
  bytes: number;
};

/**
 * Genera el PNG de la firma en memoria: conserva el Blob para previsualización
 * local y entrega base64 únicamente para transporte (`ConformidadRequest.firma_base64`).
 */
export async function generarPngFirma(canvas: HTMLCanvasElement): Promise<FirmaPngGenerada> {
  const blob = await canvasToPngBlob(canvas);
  if (blob.type && blob.type !== PNG_MIME_TYPE) {
    throw new Error(`Formato inesperado al exportar firma: ${blob.type}.`);
  }
  const base64 = await blobABase64(blob);
  return { blob, base64, bytes: blob.size };
}
