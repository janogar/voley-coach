package com.voleycoach.dto;

import java.time.Instant;
import java.util.List;

import com.voleycoach.model.Equipo;
import com.voleycoach.model.Jugadora;

// El equipo con todo su plantel, también las jugadoras dadas de baja.
public record EquipoResponse(
        int id,
        String nombre,
        String categoria,
        String temporada,
        boolean archivado,
        Instant creadoEn,
        List<JugadoraResponse> jugadoras) {

    public static EquipoResponse de(Equipo e, List<Jugadora> jugadoras) {
        return new EquipoResponse(
                e.getId(), e.getNombre(), e.getCategoria(), e.getTemporada(), e.isArchivado(), e.getCreadoEn(),
                jugadoras.stream().map(JugadoraResponse::de).toList());
    }
}
