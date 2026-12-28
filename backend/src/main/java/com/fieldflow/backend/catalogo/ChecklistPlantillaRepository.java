package com.fieldflow.backend.catalogo;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ChecklistPlantillaRepository extends JpaRepository<ChecklistPlantilla, UUID> {

    List<ChecklistPlantilla> findByTipoServicioIdAndActivaTrueOrderByVersionDesc(UUID tipoServicioId);
}
