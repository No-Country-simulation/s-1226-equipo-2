package com.fieldflow.backend.evidencia;

import com.fieldflow.backend.ejecucion.Ejecucion;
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
@Table(name = "evidencia_foto")
@Getter
@Setter
public class EvidenciaFoto {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ejecucion_id", nullable = false)
    private Ejecucion ejecucion;

    @Column(nullable = false)
    private EvidenciaTipo tipo = EvidenciaTipo.FOTO;

    @Column(name = "storage_path", nullable = false, length = 500)
    private String storagePath;

    @Column(name = "mime_type", nullable = false, length = 100)
    private String mimeType = "image/jpeg";

    private Integer ancho;

    private Integer alto;

    private Integer bytes;

    @Column(length = 64)
    private String sha256;

    @Column(name = "capturada_en")
    private Instant capturadaEn;

    @Column(name = "subida_en", nullable = false)
    private Instant subidaEn;

    @Column(name = "idempotency_key", unique = true, length = 128)
    private String idempotencyKey;

    @PrePersist
    void prePersist() {
        if (id == null) {
            id = UUID.randomUUID();
        }
        if (subidaEn == null) {
            subidaEn = Instant.now();
        }
    }
}
