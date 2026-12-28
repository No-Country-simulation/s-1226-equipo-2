package com.fieldflow.backend.ot;

import com.fieldflow.backend.auth.SessionUser;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping
@RequiredArgsConstructor
public class OtController {

    private final OtService service;

    @GetMapping("/me/ots")
    public ResponseEntity<PaginaOTResumen> listarMisOts(
            @RequestParam(required = false) LocalDate desde,
            @RequestParam(required = false) LocalDate hasta,
            @RequestParam(required = false) OtEstado estado,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(name = "page_size", defaultValue = "20") int pageSize,
            Authentication authentication) {
        SessionUser user = (SessionUser) authentication.getPrincipal();
        validarPaginacion(page, pageSize);
        return ResponseEntity.ok(service.listar(
                user.getSub(), new OtFiltros(desde, hasta, estado), page, pageSize));
    }

    @GetMapping("/ots")
    public ResponseEntity<PaginaOTResumen> listarOts(
            @RequestParam(required = false) LocalDate desde,
            @RequestParam(required = false) LocalDate hasta,
            @RequestParam(required = false) OtEstado estado,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(name = "page_size", defaultValue = "20") int pageSize) {
        validarPaginacion(page, pageSize);
        return ResponseEntity.ok(service.listar(
                null, new OtFiltros(desde, hasta, estado), page, pageSize));
    }

    @PostMapping("/ots")
    public ResponseEntity<OTDetalle> crearOt(
            @RequestHeader("Idempotency-Key") String idempotencyKey,
            @Valid @RequestBody OtCrearRequest request,
            Authentication authentication) {
        SessionUser user = (SessionUser) authentication.getPrincipal();
        OTDetalle detalle = service.crearOt(request, idempotencyKey, user);
        return ResponseEntity.status(201).body(detalle);
    }

    @GetMapping("/ots/{otId}")
    public ResponseEntity<OTDetalle> obtenerOt(
            @PathVariable UUID otId,
            Authentication authentication) {
        SessionUser user = (SessionUser) authentication.getPrincipal();
        return ResponseEntity.ok(service.obtener(otId, user));
    }

    private void validarPaginacion(int page, int pageSize) {
        if (page < 1 || pageSize < 1 || pageSize > 100) {
            throw new com.fieldflow.backend.error.ReglaNegocioException(
                    "solicitud_invalida", "page >= 1 y page_size entre 1 y 100");
        }
    }
}
