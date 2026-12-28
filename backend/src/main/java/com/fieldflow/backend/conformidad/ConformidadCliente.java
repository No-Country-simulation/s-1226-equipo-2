package com.fieldflow.backend.conformidad;

import com.fieldflow.backend.ejecucion.Ejecucion;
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
@Table(name = "conformidad_cliente")
@Getter
@Setter
public class ConformidadCliente {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ejecucion_id", nullable = false, unique = true)
    private Ejecucion ejecucion;

    @Column(name = "firmante_nombre", length = 200)
    private String firmanteNombre;

    @Column(name = "firmante_cargo", length = 200)
    private String firmanteCargo;

    @Column(nullable = false)
    private ConformidadResultado resultado;

    @Column(length = 2000)
    private String comentario;

    @Column(name = "firma_storage_path", length = 500)
    private String firmaStoragePath;

    @Column(name = "registrada_en", nullable = false)
    private Instant registradaEn;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "registrada_por")
    private Usuario registradaPor;

    @PrePersist
    void prePersist() {
        if (id == null) {
            id = UUID.randomUUID();
        }
        if (registradaEn == null) {
            registradaEn = Instant.now();
        }
    }
}
