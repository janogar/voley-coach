package com.voleycoach.dto;

import java.time.Instant;

import com.voleycoach.model.TipoEventoAuditoria;

// actorId es null cuando lo hizo el sistema.
public record EventoAuditoriaResponse(
        int id,
        TipoEventoAuditoria tipo,
        Integer actorId,
        int afectadoId,
        Instant fecha,
        String detalle) {
}
