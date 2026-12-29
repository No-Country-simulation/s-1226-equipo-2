package com.fieldflow.backend.ot;

import com.fieldflow.backend.ejecucion.EjecucionDto;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record OTDetalle(
        UUID id,
        String codigo,
        OtEstado estado,
        Prioridad prioridad,
        Instant ventanaInicio,
        Instant ventanaFin,
        ClienteRef cliente,
        SedeRef sede,
        EquipoRef equipo,
        TipoServicioRef tipoServicio,
        boolean sincronizado,
        SyncEstado syncEstado,
        String descripcion,
        int duracionMin,
        List<AsignacionDto> asignaciones,
        List<ChecklistItemDto> plantillaChecklist,
        EjecucionDto ultimaEjecucion,
        List<HistorialEstadoDto> historial,
        Instant estadoActualizadoEn) {
}
