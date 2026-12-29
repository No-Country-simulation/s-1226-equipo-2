package com.fieldflow.backend.catalogo;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "cliente")
@Getter
@Setter
public class Cliente {

    @Id
    private UUID id;

    @Column(nullable = false, length = 200)
    private String nombre;

    @Column(length = 200)
    private String contacto;

    @Column(length = 50)
    private String telefono;

    @Column(length = 255)
    private String email;

    @Column(name = "creado_en", nullable = false)
    private Instant creadoEn;

    @PrePersist
    void prePersist() {
        if (id == null) {
            id = UUID.randomUUID();
        }
        if (creadoEn == null) {
            creadoEn = Instant.now();
        }
    }
}
