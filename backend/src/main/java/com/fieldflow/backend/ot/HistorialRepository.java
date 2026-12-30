package com.fieldflow.backend.ot;

import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface HistorialRepository extends JpaRepository<HistorialEstadoOt, Long> {

    List<HistorialEstadoOt> findByOtIdOrderByOcurridoEnDescIdDesc(UUID otId);

    @EntityGraph(attributePaths = {"ot", "actor"})
    Page<HistorialEstadoOt> findByOtEquipoIdOrderByOcurridoEnDescIdDesc(
            UUID equipoId, Pageable pageable);
}
