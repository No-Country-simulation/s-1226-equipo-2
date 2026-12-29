package com.fieldflow.backend.ot;

import java.time.Instant;
import java.time.LocalDate;

/** Filtros de listado de OTs (desde/hasta en formato fecha sobre ventana_inicio). */
public record OtFiltros(LocalDate desde, LocalDate hasta, OtEstado estado) {
}
