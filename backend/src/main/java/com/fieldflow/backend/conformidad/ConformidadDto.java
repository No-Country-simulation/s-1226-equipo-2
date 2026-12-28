package com.fieldflow.backend.conformidad;

import com.fieldflow.backend.conformidad.ConformidadResultado;
import java.time.Instant;
import java.util.UUID;

public record ConformidadDto(
        UUID id, UUID ejecucionId, String firmanteNombre, String firmanteCargo,
        ConformidadResultado resultado, String comentario, String firmaUrl,
        Instant registradaEn) {
}
