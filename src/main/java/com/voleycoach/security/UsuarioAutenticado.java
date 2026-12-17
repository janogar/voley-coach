package com.voleycoach.security;

import com.voleycoach.model.Rol;

// Usuario autenticado tal como lo ven los controllers y services.
public record UsuarioAutenticado(int id, Rol rol) {
}
