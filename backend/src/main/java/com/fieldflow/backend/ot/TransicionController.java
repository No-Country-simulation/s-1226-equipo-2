package com.fieldflow.backend.ot;

import com.fieldflow.backend.auth.SessionUser;
import jakarta.validation.Valid;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class TransicionController {

    private final TransicionService service;

    @PostMapping("/ots/{otId}/transiciones")
    public ResponseEntity<OTDetalle> transicionar(
            @PathVariable UUID otId,
            @RequestHeader("Idempotency-Key") String idempotencyKey,
            @Valid @RequestBody TransicionRequest request,
            Authentication authentication) {
        SessionUser user = (SessionUser) authentication.getPrincipal();
        return ResponseEntity.ok(
                service.transicionar(otId, request, idempotencyKey, user));
    }
}
