package com.fieldflow.backend.ejecucion;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EjecucionRepository extends JpaRepository<Ejecucion, UUID> {

    Optional<Ejecucion> findFirstByOtIdOrderByNumeroEjecucionDesc(UUID otId);

    List<Ejecucion> findByOtIdOrderByNumeroEjecucionAsc(UUID otId);

    long countByOtId(UUID otId);

    Optional<Ejecucion> findByOtIdAndCerradaEnIsNull(UUID otId);
}
