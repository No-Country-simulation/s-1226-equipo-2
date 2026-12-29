package com.fieldflow.backend.catalogo;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TipoServicioRepository extends JpaRepository<TipoServicio, UUID> {

    List<TipoServicio> findByActivoTrue();
}
