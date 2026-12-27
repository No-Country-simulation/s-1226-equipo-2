package com.fieldflow.backend.ot;

import com.fieldflow.backend.auth.Perfil;
import java.time.Instant;

public record HistorialEstadoDto(
        OtEstado estadoAnterior,
        OtEstado estadoNuevo,
        String evento,
        String motivo,
        Perfil actor,
        Instant ocurridoEn) {
}
