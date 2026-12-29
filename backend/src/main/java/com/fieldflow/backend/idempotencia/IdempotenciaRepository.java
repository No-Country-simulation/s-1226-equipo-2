package com.fieldflow.backend.idempotencia;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface IdempotenciaRepository extends JpaRepository<Idempotencia, IdempotenciaId> {

    Optional<Idempotencia> findByIdEndpointAndIdClave(String endpoint, String clave);
}
