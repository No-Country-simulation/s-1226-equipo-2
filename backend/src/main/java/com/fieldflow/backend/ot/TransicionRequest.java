package com.fieldflow.backend.ot;

import jakarta.validation.constraints.NotNull;

public record TransicionRequest(
        @NotNull TransicionEvento evento,
        @NotNull OtEstado estadoEsperado,
        String motivo,
        TransicionPayload payload) {
}
