package com.voleycoach.dto;

import java.util.LinkedHashSet;
import java.util.List;

import com.voleycoach.model.Nivel;
import com.voleycoach.model.Objetivo;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import tools.jackson.databind.JsonNode;

// Cuerpo de POST y PUT /api/ejercicios. Los textos se recortan antes de
// validar; una descripción en blanco queda vacía (null) y las etiquetas
// repetidas se guardan una sola vez.
// dibujo: opcional. Sin él, el POST guarda uno vacío y el PUT conserva el que
// había. version: solo la usa el PUT, donde es obligatoria (decisión 34).
public record EjercicioRequest(
        @NotBlank @Size(max = 100) String nombre,
        @NotNull Objetivo objetivo,
        @Size(max = 4000) String descripcion,
        @NotNull Nivel nivel,
        @Min(1) @Max(180) Integer duracionMinutos,
        @Size(max = 10) List<@NotBlank @Size(max = 30) String> etiquetas,
        JsonNode dibujo,
        Integer version) {

    public EjercicioRequest {
        nombre = nombre == null ? null : nombre.trim();
        descripcion = descripcion == null || descripcion.isBlank() ? null : descripcion.trim();
        etiquetas = etiquetas == null ? List.of()
                : List.copyOf(new LinkedHashSet<>(
                        etiquetas.stream().map(e -> e == null ? "" : e.trim()).toList()));
        if (dibujo != null && dibujo.isNull()) {
            dibujo = null;
        }
    }
}
