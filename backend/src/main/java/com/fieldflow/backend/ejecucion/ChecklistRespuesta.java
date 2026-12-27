package com.fieldflow.backend.ejecucion;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "checklist_respuesta", uniqueConstraints = @UniqueConstraint(
        name = "uk_checklist_respuesta_ej_item",
        columnNames = {"ejecucion_id", "item_id"}))
@Getter
@Setter
public class ChecklistRespuesta {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ejecucion_id", nullable = false)
    private Ejecucion ejecucion;

    @Column(name = "item_id", nullable = false, length = 50)
    private String itemId;

    @Column(nullable = false, length = 300)
    private String etiqueta;

    @Column(nullable = false, length = 20)
    private TipoChecklistItem tipo = TipoChecklistItem.BOOLEANO;

    @Column(length = 500)
    private String resultado;

    private BigDecimal valor;

    @Column(length = 1000)
    private String observacion;

    @Column(nullable = false)
    private boolean completado;

    @Column(name = "actualizado_en", nullable = false)
    private Instant actualizadoEn;

    @PrePersist
    void prePersist() {
        if (id == null) {
            id = UUID.randomUUID();
        }
        if (actualizadoEn == null) {
            actualizadoEn = Instant.now();
        }
    }
}
