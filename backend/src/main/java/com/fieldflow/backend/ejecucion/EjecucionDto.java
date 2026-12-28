package com.fieldflow.backend.ejecucion;

import com.fieldflow.backend.conformidad.ConformidadDto;
import com.fieldflow.backend.evidencia.EvidenciaDto;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record EjecucionDto(
        UUID id, UUID otId, int numeroEjecucion, Instant iniciadaEn, Instant cerradaEn,
        String notas, String observaciones,
        List<ChecklistRespuestaDto> checklist,
        List<MedicionDto> mediciones,
        List<EvidenciaDto> evidencias,
        ConformidadDto conformidad) {
}
