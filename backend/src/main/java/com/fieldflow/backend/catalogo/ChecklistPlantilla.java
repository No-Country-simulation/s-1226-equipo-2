package com.fieldflow.backend.catalogo;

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
@Table(name = "checklist_plantilla", uniqueConstraints = @UniqueConstraint(
        name = "uk_checklist_plantilla_tipo_version",
        columnNames = {"tipo_servicio_id", "version"}))
@Getter
@Setter
public class ChecklistPlantilla {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "tipo_servicio_id", nullable = false)
    private TipoServicio tipoServicio;

    @Column(nullable = false)
    private int version = 1;

    /** JSON: [{"id":"item_1","etiqueta":"...","tipo":"booleano|texto|numero"}] */
    @Column(nullable = false, length = 8000)
    private String items;

    @Column(nullable = false)
    private boolean activa = true;

    @Column(name = "creada_en", nullable = false)
    private Instant creadaEn;

    @PrePersist
    void prePersist() {
        if (id == null) {
            id = UUID.randomUUID();
        }
        if (creadaEn == null) {
            creadaEn = Instant.now();
        }
    }
}
