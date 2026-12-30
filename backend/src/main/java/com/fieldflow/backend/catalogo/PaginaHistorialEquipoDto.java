package com.fieldflow.backend.catalogo;

import java.util.List;

public record PaginaHistorialEquipoDto(
        List<HistorialEquipoItemDto> items,
        int page,
        int pageSize,
        long total) {
}
