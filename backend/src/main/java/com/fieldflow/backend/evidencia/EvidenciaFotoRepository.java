package com.fieldflow.backend.evidencia;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EvidenciaFotoRepository extends JpaRepository<EvidenciaFoto, UUID> {

    List<EvidenciaFoto> findByEjecucionIdOrderBySubidaEnAsc(UUID ejecucionId);

    Optional<EvidenciaFoto> findByIdempotencyKey(String idempotencyKey);

    boolean existsByEjecucionIdAndIdempotencyKey(UUID ejecucionId, String idempotencyKey);

    Optional<EvidenciaFoto> findByEjecucionIdAndSha256(UUID ejecucionId, String sha256);
}
