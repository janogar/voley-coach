package com.voleycoach.dto;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.temporal.ChronoUnit;
import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

// Cuerpo de PUT /api/entrenamientos/{id}: guarda el entrenamiento entero, con
// sus bloques en orden (decisión 34). Los textos se recortan y en blanco quedan
// null; la hora se trunca a minutos. El equipo no se cambia (decisión 42).
// bloques es obligatorio a propósito: olvidarlo no debe borrar todos.
public record EntrenamientoCambioRequest(
        @NotNull LocalDate fecha,
        LocalTime hora,
        @Size(max = 500) String objetivo,
        @NotNull List<@NotNull @Valid BloqueRequest> bloques,
        @NotNull Integer version) {

    public EntrenamientoCambioRequest {
        hora = hora == null ? null : hora.truncatedTo(ChronoUnit.MINUTES);
        objetivo = objetivo == null || objetivo.isBlank() ? null : objetivo.trim();
    }
}
