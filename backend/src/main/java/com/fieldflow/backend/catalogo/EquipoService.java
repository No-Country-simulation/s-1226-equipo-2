package com.fieldflow.backend.catalogo;

import com.fieldflow.backend.error.NoEncontradoException;
import com.fieldflow.backend.ot.HistorialEstadoOt;
import com.fieldflow.backend.ot.HistorialRepository;
import com.fieldflow.backend.ot.OtMapper;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class EquipoService {

    private final EquipoRepository equipoRepo;
    private final HistorialRepository historialRepo;
    private final OtMapper otMapper;

    @Transactional(readOnly = true)
    public PaginaHistorialEquipoDto historial(UUID equipoId, int page, int pageSize) {
        if (!equipoRepo.existsById(equipoId)) {
            throw new NoEncontradoException("equipo " + equipoId + " no existe");
        }
        Page<HistorialEstadoOt> found = historialRepo
                .findByOtEquipoIdOrderByOcurridoEnDescIdDesc(
                        equipoId, PageRequest.of(page - 1, pageSize));
        List<HistorialEquipoItemDto> items = found.getContent().stream()
                .map(this::toItem)
                .toList();
        return new PaginaHistorialEquipoDto(items, page, pageSize, found.getTotalElements());
    }

    private HistorialEquipoItemDto toItem(HistorialEstadoOt h) {
        String resumen = (h.getMotivo() != null && !h.getMotivo().isBlank())
                ? h.getMotivo()
                : "Evento " + h.getEvento();
        return new HistorialEquipoItemDto(
                h.getOt().getId(),
                h.getOt().getCodigo(),
                h.getEstadoNuevo(),
                h.getOcurridoEn(),
                resumen,
                h.getActor() == null ? null : otMapper.toPerfil(h.getActor()));
    }
}
