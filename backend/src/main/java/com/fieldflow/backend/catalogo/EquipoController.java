package com.fieldflow.backend.catalogo;

import com.fieldflow.backend.error.ReglaNegocioException;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class EquipoController {

    private final EquipoService service;

    @GetMapping("/equipos/{equipoId}/historial")
    public ResponseEntity<PaginaHistorialEquipoDto> historial(
            @PathVariable UUID equipoId,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(name = "page_size", defaultValue = "10") int pageSize) {
        if (page < 1 || pageSize < 1 || pageSize > 100) {
            throw new ReglaNegocioException(
                    "solicitud_invalida", "page >= 1 y page_size entre 1 y 100");
        }
        return ResponseEntity.ok(service.historial(equipoId, page, pageSize));
    }
}
