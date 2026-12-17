package com.voleycoach.dto;

import jakarta.validation.constraints.NotNull;

// El largo de la nueva lo valida PasswordService.validar.
public record CambiarPasswordRequest(@NotNull String passwordActual, @NotNull String passwordNueva) {
}
