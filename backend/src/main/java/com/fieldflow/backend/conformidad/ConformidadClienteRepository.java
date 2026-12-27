package com.fieldflow.backend.conformidad;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ConformidadClienteRepository extends JpaRepository<ConformidadCliente, UUID> {

    Optional<ConformidadCliente> findByEjecucionId(UUID ejecucionId);

    boolean existsByEjecucionId(UUID ejecucionId);
}
