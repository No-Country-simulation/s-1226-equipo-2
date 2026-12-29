package com.fieldflow.backend.ejecucion;

import java.util.List;

/** Cuerpo de PATCH /ejecuciones/{id} (autosave). */
public record EjecucionPatch(
        String notas,
        String observaciones,
        List<ChecklistItemPatch> checklist,
        List<MedicionDto> mediciones) {

    public record ChecklistItemPatch(
            String id,
            String etiqueta,
            String tipo,
            String resultado,
            Double valor,
            String observacion,
            Boolean completado) {
    }
}
