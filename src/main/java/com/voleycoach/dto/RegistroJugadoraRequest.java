package com.voleycoach.dto;

import com.voleycoach.model.Asistencia;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

// Asistencia y nota de una jugadora dentro del PUT de un registro (decisiones
// 56 y 57). La nota se recorta y en blanco queda null.
public record RegistroJugadoraRequest(
        @NotNull Integer jugadoraId,
        Asistencia asistencia,
        @Size(max = 2000) String nota) {

    public RegistroJugadoraRequest {
        nota = nota == null || nota.isBlank() ? null : nota.trim();
    }
}
