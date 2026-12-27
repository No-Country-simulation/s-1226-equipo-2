package com.fieldflow.backend.ot;

import com.fieldflow.backend.auth.Perfil;
import java.time.Instant;
import java.util.UUID;

public record AsignacionDto(
        UUID id, Perfil tecnico, boolean esDueno, Instant ventanaInicio, Instant ventanaFin) {
}
