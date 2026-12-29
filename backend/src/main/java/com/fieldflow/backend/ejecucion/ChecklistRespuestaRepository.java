package com.fieldflow.backend.ejecucion;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ChecklistRespuestaRepository extends JpaRepository<ChecklistRespuesta, UUID> {

    List<ChecklistRespuesta> findByEjecucionIdOrderByItemIdAsc(UUID ejecucionId);

    Optional<ChecklistRespuesta> findByEjecucionIdAndItemId(UUID ejecucionId, String itemId);

    void deleteByEjecucionId(UUID ejecucionId);
}
