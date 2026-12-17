package com.voleycoach.service;

import java.time.Instant;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.voleycoach.dto.EventoAuditoriaResponse;
import com.voleycoach.model.EventoAuditoria;
import com.voleycoach.model.TipoEventoAuditoria;
import com.voleycoach.model.Usuario;
import com.voleycoach.repository.EventoAuditoriaRepository;
import com.voleycoach.repository.UsuarioRepository;

// Auditoría de seguridad. El evento se guarda en la misma transacción que la
// acción que lo causa. El detalle no lleva emails ni nombres.
@Service
@Transactional
public class AuditoriaService {

    private final EventoAuditoriaRepository eventos;
    private final UsuarioRepository usuarios;

    public AuditoriaService(EventoAuditoriaRepository eventos, UsuarioRepository usuarios) {
        this.eventos = eventos;
        this.usuarios = usuarios;
    }

    // actorId null: lo hizo el sistema.
    public void registrar(TipoEventoAuditoria tipo, Integer actorId, int afectadoId, String detalle) {
        Usuario actor = actorId == null ? null : usuarios.getReferenceById(actorId);
        eventos.save(new EventoAuditoria(
                tipo, actor, usuarios.getReferenceById(afectadoId), Instant.now(), detalle));
    }

    // Del más nuevo al más viejo.
    @Transactional(readOnly = true)
    public List<EventoAuditoriaResponse> listar() {
        return eventos.findAllByOrderByFechaDescIdDesc().stream()
                .map(e -> new EventoAuditoriaResponse(
                        e.getId(),
                        e.getTipo(),
                        e.getActor() == null ? null : e.getActor().getId(),
                        e.getAfectado().getId(),
                        e.getFecha(),
                        e.getDetalle()))
                .toList();
    }
}
