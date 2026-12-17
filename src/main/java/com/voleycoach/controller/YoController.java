package com.voleycoach.controller;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.voleycoach.dto.UsuarioResponse;
import com.voleycoach.model.Usuario;
import com.voleycoach.repository.UsuarioRepository;
import com.voleycoach.security.UsuarioPrincipal;
import com.voleycoach.service.excepcion.RecursoNoEncontradoException;

@RestController
@RequestMapping("/api/yo")
public class YoController {

    private final UsuarioRepository usuarios;

    public YoController(UsuarioRepository usuarios) {
        this.usuarios = usuarios;
    }

    // Datos del usuario autenticado. Nunca incluye el hash de la contraseña.
    @GetMapping
    public UsuarioResponse yo(@AuthenticationPrincipal UsuarioPrincipal principal) {
        Usuario usuario = usuarios.findById(principal.usuarioAutenticado().id())
                .orElseThrow(() -> new RecursoNoEncontradoException("Usuario no encontrado"));
        return new UsuarioResponse(
                usuario.getId(), usuario.getNombre(), usuario.getApellido(), usuario.getEmail(), usuario.getRol());
    }
}
