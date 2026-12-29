package com.fieldflow.backend.ot;

import java.time.Instant;
import java.util.UUID;

public record OTResumen(
        UUID id,
        String codigo,
        OtEstado estado,
        Prioridad prioridad,
        Instant ventanaInicio,
        Instant ventanaFin,
        ClienteRef cliente,
        SedeRef sede,
        EquipoRef equipo,
        TipoServicioRef tipoServicio,
        boolean sincronizado,
        SyncEstado syncEstado) {

    public static final boolean SINCRONIZADO = true;
    public static final SyncEstado SYNC_ESTADO = SyncEstado.SINCRONIZADO;
}
