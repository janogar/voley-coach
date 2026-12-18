package com.voleycoach.dto;

import java.time.Instant;

import com.voleycoach.model.Jugadora;
import com.voleycoach.model.Puesto;

// Una jugadora del plantel. activa = false: está dada de baja.
public record JugadoraResponse(
        int id,
        String nombre,
        Integer numero,
        Puesto puesto,
        boolean activa,
        Instant creadoEn) {

    public static JugadoraResponse de(Jugadora j) {
        return new JugadoraResponse(
                j.getId(), j.getNombre(), j.getNumero(), j.getPuesto(), j.isActiva(), j.getCreadoEn());
    }
}
