package com.voleycoach.dto;

import jakarta.validation.constraints.NotNull;

// Contraseña temporal: el usuario tiene que cambiarla al entrar.
public record ResetPasswordRequest(@NotNull String password) {
}
