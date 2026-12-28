package com.fieldflow.backend.ot;

import java.util.List;

public record PaginaOTResumen(
        List<OTResumen> items, int page, int pageSize, long total) {
}
