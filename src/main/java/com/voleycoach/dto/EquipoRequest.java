package com.voleycoach.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

// Cuerpo de POST y PUT /api/equipos. Los textos se recortan antes de validar;
// una categoría o temporada en blanco queda vacía (null).
public record EquipoRequest(
        @NotBlank @Size(max = 100) String nombre,
        @Size(max = 50) String categoria,
        @Size(max = 20) String temporada) {

    public EquipoRequest {
        nombre = nombre == null ? null : nombre.trim();
        categoria = categoria == null || categoria.isBlank() ? null : categoria.trim();
        temporada = temporada == null || temporada.isBlank() ? null : temporada.trim();
    }
}
