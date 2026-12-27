package com.fieldflow.backend.catalogo;

import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SedeRepository extends JpaRepository<Sede, UUID> {
}
