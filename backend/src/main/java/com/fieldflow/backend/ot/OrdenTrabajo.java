package com.fieldflow.backend.ot;

import com.fieldflow.backend.catalogo.Cliente;
import com.fieldflow.backend.catalogo.Equipo;
import com.fieldflow.backend.catalogo.Sede;
import com.fieldflow.backend.catalogo.TipoServicio;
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
@Table(name = "orden_trabajo")
@Getter
@Setter
public class OrdenTrabajo {

    @Id
    private UUID id;

    @Column(nullable = false, unique = true, length = 30)
    private String codigo;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "cliente_id", nullable = false)
    private Cliente cliente;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "sede_id", nullable = false)
    private Sede sede;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "equipo_id", nullable = false)
    private Equipo equipo;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "tipo_servicio_id", nullable = false)
    private TipoServicio tipoServicio;

    @Column(nullable = false)
    private Prioridad prioridad = Prioridad.MEDIA;

    @Column(nullable = false)
    private OtEstado estado = OtEstado.PENDIENTE;

    @Column(length = 2000)
    private String descripcion;

    @Column(name = "ventana_inicio", nullable = false)
    private Instant ventanaInicio;

    @Column(name = "ventana_fin", nullable = false)
    private Instant ventanaFin;

    @Column(name = "duracion_min", nullable = false)
    private int duracionMin = 60;

    @Column(name = "estado_actualizado_en", nullable = false)
    private Instant estadoActualizadoEn;

    @Column(name = "creado_en", nullable = false)
    private Instant creadoEn;

    @PrePersist
    void prePersist() {
        if (id == null) {
            id = UUID.randomUUID();
        }
        Instant now = Instant.now();
        if (creadoEn == null) {
            creadoEn = now;
        }
        if (estadoActualizadoEn == null) {
            estadoActualizadoEn = now;
        }
    }
}
