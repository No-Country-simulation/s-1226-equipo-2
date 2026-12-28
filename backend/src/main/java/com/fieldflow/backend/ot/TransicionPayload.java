package com.fieldflow.backend.ot;

import jakarta.validation.constraints.NotNull;
import java.time.Instant;
import java.util.UUID;

/** Campos opcionales que acompañan al comando (TransicionPayload del contrato). */
public record TransicionPayload(
        UUID tecnicoId,
        Instant ventanaInicio,
        Instant ventanaFin,
        UUID ejecucionId) {
}
