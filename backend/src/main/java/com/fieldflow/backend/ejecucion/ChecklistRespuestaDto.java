package com.fieldflow.backend.ejecucion;

import com.fieldflow.backend.ot.ChecklistItemDto;
import java.util.List;

public record ChecklistRespuestaDto(
        String id, String etiqueta, String tipo, String resultado, Double valor,
        String observacion, boolean completado) {

    public static ChecklistRespuestaDto from(ChecklistItemDto item) {
        return new ChecklistRespuestaDto(
                item.id(), item.etiqueta(), item.tipo(), null, null, null, false);
    }
}
