package com.voleycoach.dto;

import jakarta.validation.constraints.NotNull;

// Cuerpo de las acciones que piden la versión que el cliente tiene (decisión 34).
public record VersionRequest(@NotNull Integer version) {
}
