package com.fieldflow.backend.ot;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;
import java.util.UUID;

/** Cuerpo de POST /ots. */
public record OtCrearRequest(
        @NotNull UUID clienteId,
        @NotNull UUID sedeId,
        @NotNull UUID equipoId,
        @NotNull UUID tipoServicioId,
        @NotNull Prioridad prioridad,
        String descripcion,
        @Min(value = 15, message = "duracion_min minimo es 15") Integer duracionMin,
        @NotNull Instant ventanaInicio,
        @NotNull Instant ventanaFin,
        UUID tecnicoId) {
}
