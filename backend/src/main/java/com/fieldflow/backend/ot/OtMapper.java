package com.fieldflow.backend.ot;

import com.fieldflow.backend.auth.Perfil;
import com.fieldflow.backend.catalogo.Cliente;
import com.fieldflow.backend.catalogo.Equipo;
import com.fieldflow.backend.catalogo.Sede;
import com.fieldflow.backend.catalogo.TipoServicio;
import com.fieldflow.backend.ejecucion.EjecucionDto;
import com.fieldflow.backend.user.Usuario;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/** Mapea entidades del dominio OT a los DTOs del contrato. */
@Component
@RequiredArgsConstructor
public class OtMapper {

    public ClienteRef toRef(Cliente c) {
        return new ClienteRef(c.getId(), c.getNombre(), c.getContacto(), c.getTelefono());
    }

    public SedeRef toRef(Sede s) {
        return new SedeRef(
                s.getId(), s.getNombre(), s.getDireccion(), s.getReferencia(),
                s.getCiudad(), s.getZonaHoraria());
    }

    public EquipoRef toRef(Equipo e) {
        return new EquipoRef(
                e.getId(), e.getNombre(), e.getMarca(), e.getModelo(),
                e.getNumeroSerie(), e.getCriticidad());
    }

    public TipoServicioRef toRef(TipoServicio t) {
        return new TipoServicioRef(
                t.getId(), t.getCodigo(), t.getNombre(), t.getDuracionEstimadaMin(),
                t.isRequiereFoto(), t.isRequiereFirma());
    }

    public AsignacionDto toDto(AsignacionOt a) {
        return new AsignacionDto(
                a.getId(),
                new Perfil(
                        a.getTecnico().getId(),
                        a.getTecnico().getNombre(),
                        a.getTecnico().getRol(),
                        a.getTecnico().getTelefono()),
                a.isEsDueno(),
                a.getVentanaInicio(),
                a.getVentanaFin());
    }

    public HistorialEstadoDto toDto(HistorialEstadoOt h) {
        return new HistorialEstadoDto(
                h.getEstadoAnterior(),
                h.getEstadoNuevo(),
                h.getEvento(),
                h.getMotivo(),
                h.getActor() == null ? null : toPerfil(h.getActor()),
                h.getOcurridoEn());
    }

    public Perfil toPerfil(Usuario u) {
        return new Perfil(u.getId(), u.getNombre(), u.getRol(), u.getTelefono());
    }

    public OTResumen toResumen(OrdenTrabajo ot) {
        return new OTResumen(
                ot.getId(),
                ot.getCodigo(),
                ot.getEstado(),
                ot.getPrioridad(),
                ot.getVentanaInicio(),
                ot.getVentanaFin(),
                toRef(ot.getCliente()),
                toRef(ot.getSede()),
                toRef(ot.getEquipo()),
                toRef(ot.getTipoServicio()),
                OTResumen.SINCRONIZADO,
                OTResumen.SYNC_ESTADO);
    }

    public OTDetalle toDetalle(
            OrdenTrabajo ot,
            List<AsignacionDto> asignaciones,
            List<ChecklistItemDto> plantillaChecklist,
            EjecucionDto ultimaEjecucion,
            List<HistorialEstadoDto> historial) {
        OTResumen resumen = toResumen(ot);
        return new OTDetalle(
                resumen.id(),
                resumen.codigo(),
                resumen.estado(),
                resumen.prioridad(),
                resumen.ventanaInicio(),
                resumen.ventanaFin(),
                resumen.cliente(),
                resumen.sede(),
                resumen.equipo(),
                resumen.tipoServicio(),
                resumen.sincronizado(),
                resumen.syncEstado(),
                ot.getDescripcion(),
                ot.getDuracionMin(),
                asignaciones,
                plantillaChecklist,
                ultimaEjecucion,
                historial,
                ot.getEstadoActualizadoEn());
    }
}
