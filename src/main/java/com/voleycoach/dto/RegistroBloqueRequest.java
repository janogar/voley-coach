package com.voleycoach.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

// Datos de un bloque dentro del PUT de un registro (decisión 55).
public record RegistroBloqueRequest(
        @NotNull Integer bloqueId,
        @NotNull Boolean hecho,
        @Min(0) @Max(600) Integer minutosReales) {
}
