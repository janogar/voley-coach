package com.voleycoach.dto;

import com.voleycoach.model.TipoBloque;

// Un bloque del entrenamiento en la respuesta del registro.
public record RegistroBloqueResponse(
        int bloqueId,
        TipoBloque tipo,
        String titulo,
        Integer duracionMinutos,
        boolean hecho,
        Integer minutosReales) {
}
