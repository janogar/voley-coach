package com.voleycoach.dto;

import com.voleycoach.model.Usuario;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

// Alta de un COACH por el administrador, con contraseña temporal. El email se
// normaliza antes de validar, así espacios y mayúsculas no hacen fallar @Email.
public record CrearUsuarioRequest(
        @NotBlank @Size(max = 255) String nombre,
        @NotBlank @Size(max = 255) String apellido,
        @NotBlank @Email @Size(max = 255) String email,
        @NotNull String password) {

    public CrearUsuarioRequest {
        email = Usuario.normalizarEmail(email);
    }
}
