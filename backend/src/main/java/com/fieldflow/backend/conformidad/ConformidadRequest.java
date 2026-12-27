package com.fieldflow.backend.conformidad;

import jakarta.validation.constraints.NotNull;

/** Cuerpo de POST /ejecuciones/{id}/conformidad. */
public record ConformidadRequest(
        String firmanteNombre,
        String firmanteCargo,
        @NotNull ConformidadResultado resultado,
        String comentario,
        String firmaBase64) {
}
