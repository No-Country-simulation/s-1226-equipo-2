package com.fieldflow.backend.ot;

import com.fieldflow.backend.user.Usuario;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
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
@Table(name = "historial_estado_ot")
@Getter
@Setter
public class HistorialEstadoOt {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ot_id", nullable = false)
    private OrdenTrabajo ot;

    @Column(name = "estado_anterior")
    private OtEstado estadoAnterior;

    @Column(name = "estado_nuevo", nullable = false)
    private OtEstado estadoNuevo;

    @Column(nullable = false, length = 50)
    private String evento;

    @Column(length = 1000)
    private String motivo;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "actor_id")
    private Usuario actor;

    @Column(nullable = false, length = 4000)
    private String payload = "{}";

    @Column(name = "ocurrido_en", nullable = false)
    private Instant ocurridoEn;

    @PrePersist
    void prePersist() {
        if (ocurridoEn == null) {
            ocurridoEn = Instant.now();
        }
    }
}
