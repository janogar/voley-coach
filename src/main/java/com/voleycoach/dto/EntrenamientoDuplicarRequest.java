package com.voleycoach.dto;

import java.time.LocalDate;

import jakarta.validation.constraints.NotNull;

// Cuerpo de POST /api/entrenamientos/{id}/duplicar: al duplicar se elige la
// fecha y el equipo (decisión 42).
public record EntrenamientoDuplicarRequest(
        @NotNull LocalDate fecha,
        @NotNull Integer equipoId) {
}
