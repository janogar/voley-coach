package com.voleycoach.dto;

import com.voleycoach.model.Rol;
import com.voleycoach.model.Usuario;

// apellido es null en los usuarios que no lo cargaron (el ADMIN inicial).
public record UsuarioResponse(
        int id,
        String nombre,
        String apellido,
        String email,
        Rol rol) {

    // Nunca incluye el hash de la contraseña.
    public static UsuarioResponse de(Usuario usuario) {
        return new UsuarioResponse(
                usuario.getId(), usuario.getNombre(), usuario.getApellido(), usuario.getEmail(), usuario.getRol());
    }
}
