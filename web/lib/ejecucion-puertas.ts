import type { ChecklistRespuesta } from "@/lib/api/openapi-types";

export type ItemParaPuerta = Pick<
  ChecklistRespuesta,
  "tipo" | "resultado" | "valor" | "observacion"
>;

export type PuertasCompletarTrabajo = {
  totalItems: number;
  itemsCompletos: number;
  itemsPendientes: number;
  naSinJustificar: number;
  checklistTieneItems: boolean;
  checklistOk: boolean;
  tieneNotaUObservacion: boolean;
  fotosBloquean: false;
  cumple: boolean;
  motivosBloqueo: string[];
};

export function esResultadoNa(resultado: string | null | undefined): boolean {
  return (resultado ?? "").trim().toUpperCase() === "N/A";
}

/**
 * Regla de ítem completo alineada con schema.sql (validar_trabajo_para_conformidad):
 * - N/A exige observacion/justificación no vacía (constraint D14 y §8.5).
 * - numero exige valor numérico finito.
 * - booleano/texto exigen resultado no vacío.
 */
export function esItemChecklistValido(item: ItemParaPuerta): boolean {
  if (esResultadoNa(item.resultado)) {
    return Boolean(item.observacion?.trim());
  }
  if (item.tipo === "numero") {
    return typeof item.valor === "number" && Number.isFinite(item.valor);
  }
  return Boolean(item.resultado?.trim());
}

/**
 * Puertas de cliente para `completar_trabajo` (tasks 3.1, D14, D25):
 * checklist 100% (no vacío y N/A justificados) + >=1 nota u observación general.
 * Las fotos NO participan de la evaluación: nunca bloquean `completar_trabajo`.
 */
export function evaluarPuertasCompletarTrabajo(input: {
  checklist: ItemParaPuerta[];
  notas?: string | null;
  observaciones?: string | null;
}): PuertasCompletarTrabajo {
  const { checklist, notas, observaciones } = input;
  const totalItems = checklist.length;
  const checklistTieneItems = totalItems > 0;

  let itemsCompletos = 0;
  let naSinJustificar = 0;
  for (const item of checklist) {
    if (esItemChecklistValido(item)) itemsCompletos += 1;
    if (esResultadoNa(item.resultado) && !item.observacion?.trim()) {
      naSinJustificar += 1;
    }
  }

  const itemsPendientes = totalItems - itemsCompletos;
  const checklistOk =
    checklistTieneItems && itemsPendientes === 0 && naSinJustificar === 0;
  const tieneNotaUObservacion = Boolean(notas?.trim() || observaciones?.trim());

  const motivosBloqueo: string[] = [];
  if (!checklistTieneItems) {
    motivosBloqueo.push("El snapshot de checklist está vacío: se requiere checklist para validar el 100%.");
  } else if (!checklistOk) {
    motivosBloqueo.push(
      `Checklist incompleto: ${itemsCompletos} de ${totalItems} ítems completos (${itemsPendientes} pendiente${itemsPendientes === 1 ? "" : "s"}).`
    );
  }
  if (naSinJustificar > 0) {
    motivosBloqueo.push(
      `${naSinJustificar} ítem${naSinJustificar === 1 ? "" : "s"} marcado${naSinJustificar === 1 ? "" : "s"} como N/A sin justificación obligatoria.`
    );
  }
  if (!tieneNotaUObservacion) {
    motivosBloqueo.push("Falta al menos una nota u observación general de la ejecución.");
  }

  return {
    totalItems,
    itemsCompletos,
    itemsPendientes,
    naSinJustificar,
    checklistTieneItems,
    checklistOk,
    tieneNotaUObservacion,
    fotosBloquean: false,
    cumple: checklistOk && tieneNotaUObservacion,
    motivosBloqueo,
  };
}
