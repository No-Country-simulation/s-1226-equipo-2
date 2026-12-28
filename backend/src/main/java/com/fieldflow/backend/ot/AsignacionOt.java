package com.fieldflow.backend.ot;

import com.fieldflow.backend.user.Usuario;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "asignacion_ot")
@Getter
@Setter
public class AsignacionOt {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ot_id", nullable = false)
    private OrdenTrabajo ot;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "tecnico_id", nullable = false)
    private Usuario tecnico;

    @Column(name = "es_dueno", nullable = false)
    private boolean esDueno;

    @Column(name = "ventana_inicio", nullable = false)
    private Instant ventanaInicio;

    @Column(name = "ventana_fin", nullable = false)
    private Instant ventanaFin;

    @Column(name = "asignada_en", nullable = false)
    private Instant asignadaEn;

    @Column(nullable = false)
    private boolean activa = true;

    @PrePersist
    void prePersist() {
        if (id == null) {
            id = UUID.randomUUID();
        }
        if (asignadaEn == null) {
            asignadaEn = Instant.now();
        }
    }
}
