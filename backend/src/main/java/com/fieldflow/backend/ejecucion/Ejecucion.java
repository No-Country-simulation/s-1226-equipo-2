package com.fieldflow.backend.ejecucion;

import com.fieldflow.backend.ot.OrdenTrabajo;
import com.fieldflow.backend.user.Usuario;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.time.Instant;
import java.util.UUID;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "ejecucion_intervencion", uniqueConstraints = @UniqueConstraint(
        name = "uk_ejecucion_ot_numero",
        columnNames = {"ot_id", "numero_ejecucion"}))
@Getter
@Setter
public class Ejecucion {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ot_id", nullable = false)
    private OrdenTrabajo ot;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "tecnico_id", nullable = false)
    private Usuario tecnico;

    @Column(name = "numero_ejecucion", nullable = false)
    private int numeroEjecucion = 1;

    @Column(length = 4000)
    private String notas;

    @Column(length = 4000)
    private String observaciones;

    /** JSON: [{"nombre":"...","valor":"...","unidad":"..."}] */
    @Column(nullable = false, length = 4000)
    private String mediciones = "[]";

    @Column(name = "iniciada_en", nullable = false)
    private Instant iniciadaEn;

    @Column(name = "cerrada_en")
    private Instant cerradaEn;

    @PrePersist
    void prePersist() {
        if (id == null) {
            id = UUID.randomUUID();
        }
        if (iniciadaEn == null) {
            iniciadaEn = Instant.now();
        }
    }
}
