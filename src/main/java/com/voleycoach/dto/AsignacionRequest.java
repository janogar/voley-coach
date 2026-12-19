package com.voleycoach.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

// La jugadora real que ocupa un elemento del dibujo de un bloque (decisión 41).
public record AsignacionRequest(
        @NotBlank @Size(max = 100) String elementoId,
        @NotNull Integer jugadoraId) {
}
