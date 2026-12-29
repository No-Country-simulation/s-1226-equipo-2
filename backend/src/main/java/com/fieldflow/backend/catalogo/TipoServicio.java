package com.fieldflow.backend.catalogo;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.util.UUID;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "tipo_servicio")
@Getter
@Setter
public class TipoServicio {

    @Id
    private UUID id;

    @Column(nullable = false, unique = true, length = 50)
    private String codigo;

    @Column(nullable = false, length = 200)
    private String nombre;

    @Column(name = "duracion_estimada_min", nullable = false)
    private int duracionEstimadaMin = 60;

    @Column(name = "requiere_foto", nullable = false)
    private boolean requiereFoto = true;

    @Column(name = "requiere_firma", nullable = false)
    private boolean requiereFirma = true;

    @Column(nullable = false)
    private boolean activo = true;

    @PrePersist
    void prePersist() {
        if (id == null) {
            id = UUID.randomUUID();
        }
    }
}
