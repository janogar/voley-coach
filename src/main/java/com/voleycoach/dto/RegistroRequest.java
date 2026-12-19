package com.voleycoach.dto;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

// Cuerpo de PUT /api/entrenamientos/{id}/registro (decisiones 53, 55, 56, 57 y 60).
// La nota general se recorta y en blanco queda null. version es null la primera vez.
public record RegistroRequest(
        @Size(max = 4000) String notaGeneral,
        @NotNull Boolean realizado,
        Integer version,
        @NotNull List<@NotNull @Valid RegistroBloqueRequest> bloques,
        @NotNull List<@NotNull @Valid RegistroJugadoraRequest> jugadoras) {

    public RegistroRequest {
        notaGeneral = notaGeneral == null || notaGeneral.isBlank() ? null : notaGeneral.trim();
    }
}
