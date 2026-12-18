package com.voleycoach.dto;

import com.voleycoach.model.Puesto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

// Cuerpo de POST y PUT /api/equipos/{id}/jugadoras. Solo el nombre es
// obligatorio (decisión 38), y se recorta antes de validar.
public record JugadoraRequest(
        @NotBlank @Size(max = 100) String nombre,
        @Min(0) @Max(99) Integer numero,
        Puesto puesto) {

    public JugadoraRequest {
        nombre = nombre == null ? null : nombre.trim();
    }
}
