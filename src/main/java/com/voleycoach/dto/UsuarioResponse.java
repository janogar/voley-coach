package com.voleycoach.dto;

import com.voleycoach.model.Rol;

// apellido es null en los usuarios que no lo cargaron (el ADMIN inicial).
public record UsuarioResponse(
        int id,
        String nombre,
        String apellido,
        String email,
        Rol rol) {
}
