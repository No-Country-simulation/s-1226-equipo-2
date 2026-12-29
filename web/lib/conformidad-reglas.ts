import {
  CONFORMIDAD_RESULTADOS,
  type ConformidadRequest,
  type ConformidadResultado,
} from "./api/openapi-types.ts";

export const CONFORMIDAD_RESULTADO_LABELS: Record<ConformidadResultado, string> = {
  conforme: "Conforme",
  conforme_con_observaciones: "Conforme con observaciones",
  no_conforme: "No conforme",
  sin_firma: "Sin firma",
};

export const CONFORMIDAD_RESULTADO_AYUDA: Record<ConformidadResultado, string> = {
  conforme: "Exige firma PNG en canvas. Puede incluir comentario del cliente.",
  conforme_con_observaciones:
    "Exige firma PNG en canvas. Recomendable detallar las observaciones.",
  no_conforme:
    "Exige comentario/motivo obligatorio (D8). La firma PNG es opcional.",
  sin_firma:
    "Cliente ausente o sin firma: exige comentario/motivo obligatorio (D8) y no envía firma.",
};

export function isConformidadResultado(
  value: unknown
): value is ConformidadResultado {
  return (
    typeof value === "string" &&
    (CONFORMIDAD_RESULTADOS as readonly string[]).includes(value)
  );
}

export function requiereFirmaConformidad(resultado: ConformidadResultado): boolean {
  return resultado === "conforme" || resultado === "conforme_con_observaciones";
}

export function requiereComentarioConformidad(resultado: ConformidadResultado): boolean {
  return resultado === "no_conforme" || resultado === "sin_firma";
}

export type DatosConformidadFormulario = {
  resultado: ConformidadResultado;
  firmanteNombre: string;
  firmanteCargo: string;
  comentario: string;
  tieneFirma: boolean;
};

export type ErroresConformidadFormulario = {
  comentario?: string;
  firma?: string;
};

/**
 * Validación cliente 4.1 espejo de ConformidadRequest (OpenAPI) y checks de
 * `conformidad_cliente` en `contract/schema.sql`:
 * - conforme / conforme_con_observaciones: firma PNG obligatoria.
 * - no_conforme / sin_firma: comentario/motivo obligatorio (D8).
 * - firmante_nombre, firmante_cargo y comentario (en conformes) son opcionales
 *   según contrato; `sin_firma` nunca envía `firma_base64`.
 */
export function validarConformidadFormulario(datos: DatosConformidadFormulario): {
  valido: boolean;
  errores: ErroresConformidadFormulario;
  mensajes: string[];
} {
  const errores: ErroresConformidadFormulario = {};

  if (requiereComentarioConformidad(datos.resultado) && !datos.comentario.trim()) {
    errores.comentario = `El comentario/motivo es obligatorio para «${CONFORMIDAD_RESULTADO_LABELS[datos.resultado]}».`;
  }

  if (requiereFirmaConformidad(datos.resultado) && !datos.tieneFirma) {
    errores.firma = `La firma en canvas es obligatoria para «${CONFORMIDAD_RESULTADO_LABELS[datos.resultado]}».`;
  }

  const mensajes = [errores.comentario, errores.firma].filter(
    (m): m is string => Boolean(m)
  );

  return { valido: mensajes.length === 0, errores, mensajes };
}

/**
 * Construye el body JSON exacto de ConformidadRequest (OpenAPI).
 * `firmaBase64Png` proviene del PNG generado en memoria (sin prefijo data URL):
 * es solo transporte hacia el endpoint; el cliente nunca lo guarda como fuente
 * final (la firma queda como Blob PNG en memoria/local del navegador).
 */
export function construirConformidadRequest(
  datos: Omit<DatosConformidadFormulario, "tieneFirma">,
  firmaBase64Png?: string | null
): ConformidadRequest {
  const nombre = datos.firmanteNombre.trim();
  const cargo = datos.firmanteCargo.trim();
  const comentario = datos.comentario.trim();
  const firmaLimpia =
    datos.resultado === "sin_firma"
      ? ""
      : (firmaBase64Png ?? "")
          .replace(/^data:image\/png;base64,/, "")
          .trim();

  return {
    resultado: datos.resultado,
    ...(nombre ? { firmante_nombre: nombre } : {}),
    ...(cargo ? { firmante_cargo: cargo } : {}),
    ...(comentario ? { comentario: comentario } : {}),
    ...(firmaLimpia ? { firma_base64: firmaLimpia } : {}),
  };
}
