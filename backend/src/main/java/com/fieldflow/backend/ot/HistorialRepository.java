package com.fieldflow.backend.ot;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface HistorialRepository extends JpaRepository<HistorialEstadoOt, Long> {

    List<HistorialEstadoOt> findByOtIdOrderByOcurridoEnDescIdDesc(UUID otId);
}
