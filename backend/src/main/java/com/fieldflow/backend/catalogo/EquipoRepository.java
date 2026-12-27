package com.fieldflow.backend.catalogo;

import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EquipoRepository extends JpaRepository<Equipo, UUID> {
}
