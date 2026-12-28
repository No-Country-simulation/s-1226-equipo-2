package com.fieldflow.backend.idempotencia;

import com.fieldflow.backend.user.Usuario;
import jakarta.persistence.Column;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "idempotencia")
@Getter
@Setter
public class Idempotencia {

    @EmbeddedId
    private IdempotenciaId id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "actor_id")
    private Usuario actor;

    /** JSON de la respuesta HTTP original, para replay. */
    @Column(nullable = false, length = 32000)
    private String respuesta;

    @Column(name = "creada_en", nullable = false)
    private Instant creadaEn;

    @PrePersist
    void prePersist() {
        if (creadaEn == null) {
            creadaEn = Instant.now();
        }
    }
}
