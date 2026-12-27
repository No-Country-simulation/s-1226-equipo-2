package com.fieldflow.backend.ot;

import jakarta.persistence.LockModeType;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface OrdenTrabajoRepository
        extends JpaRepository<OrdenTrabajo, UUID>, JpaSpecificationExecutor<OrdenTrabajo> {

    Optional<OrdenTrabajo> findByCodigo(String codigo);

    boolean existsByCodigo(String codigo);

    Optional<OrdenTrabajo> findTopByCodigoStartingWithOrderByCodigoDesc(String prefijo);

    /** Bloqueo pesimista: serializa transiciones concurrentes de la misma OT. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select ot from OrdenTrabajo ot where ot.id = :id")
    Optional<OrdenTrabajo> findByIdForUpdate(@Param("id") UUID id);
}
