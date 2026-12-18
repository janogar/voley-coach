package com.voleycoach.dto;

import java.time.Instant;

// Un equipo en la lista: sin el plantel, con la cantidad de jugadoras activas.
public record EquipoResumenResponse(
        int id,
        String nombre,
        String categoria,
        String temporada,
        boolean archivado,
        Instant creadoEn,
        long jugadorasActivas) {
}
