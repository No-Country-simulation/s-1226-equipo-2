package com.fieldflow.backend.ot;

import java.util.UUID;

public record TipoServicioRef(
        UUID id, String codigo, String nombre, int duracionEstimadaMin,
        boolean requiereFoto, boolean requiereFirma) {
}
