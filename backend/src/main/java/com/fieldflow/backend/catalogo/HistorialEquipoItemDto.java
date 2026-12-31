package com.fieldflow.backend.catalogo;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fieldflow.backend.auth.Perfil;
import com.fieldflow.backend.ot.OtEstado;
import java.time.Instant;
import java.util.UUID;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record HistorialEquipoItemDto(
        UUID otId,
        String codigo,
        OtEstado estado,
        Instant fecha,
        String resumen,
        Perfil tecnico) {
}
