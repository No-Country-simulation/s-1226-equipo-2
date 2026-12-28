package com.fieldflow.backend.ot;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AsignacionRepository extends JpaRepository<AsignacionOt, UUID> {

    List<AsignacionOt> findByOtIdAndActivaTrue(UUID otId);

    List<AsignacionOt> findByTecnicoIdAndActivaTrue(UUID tecnicoId);

    boolean existsByOtIdAndTecnicoIdAndEsDuenoTrueAndActivaTrue(
            UUID otId, UUID tecnicoId);

    @Query("""
            select a from AsignacionOt a
            where a.tecnico.id = :tecnicoId
              and a.activa = true
              and a.ventanaInicio < :ventanaFin
              and a.ventanaFin > :ventanaInicio
              and (:excluirOtId is null or a.ot.id <> :excluirOtId)
            """)
    List<AsignacionOt> buscarSolapamiento(
            @Param("tecnicoId") UUID tecnicoId,
            @Param("ventanaInicio") java.time.Instant ventanaInicio,
            @Param("ventanaFin") java.time.Instant ventanaFin,
            @Param("excluirOtId") UUID excluirOtId);
}
