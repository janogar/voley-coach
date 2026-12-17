package com.voleycoach.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.voleycoach.dto.CambiarPasswordRequest;
import com.voleycoach.dto.LoginResponse;
import com.voleycoach.dto.UsuarioResponse;
import com.voleycoach.model.Usuario;
import com.voleycoach.repository.UsuarioRepository;
import com.voleycoach.security.UsuarioAutenticado;
import com.voleycoach.security.UsuarioPrincipal;
import com.voleycoach.service.LoginService;
import com.voleycoach.service.PasswordService;
import com.voleycoach.service.excepcion.RecursoNoEncontradoException;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/yo")
public class YoController {

    private final UsuarioRepository usuarios;
    private final PasswordService passwordService;
    private final LoginService loginService;

    public YoController(
            UsuarioRepository usuarios,
            PasswordService passwordService,
            LoginService loginService) {
        this.usuarios = usuarios;
        this.passwordService = passwordService;
        this.loginService = loginService;
    }

    // Datos del usuario autenticado. Nunca incluye el hash de la contraseña.
    @GetMapping
    public UsuarioResponse yo(@AuthenticationPrincipal UsuarioPrincipal principal) {
        Usuario usuario = usuarios.findById(principal.usuarioAutenticado().id())
                .orElseThrow(() -> new RecursoNoEncontradoException("Usuario no encontrado"));
        return UsuarioResponse.de(usuario);
    }

    // Es lo único que pide token y responde con la contraseña temporal sin
    // cambiar (ver SecurityConfig). Cierra todas las sesiones y devuelve un par
    // nuevo, sin la marca de cambio pendiente.
    @PostMapping("/password")
    public ResponseEntity<LoginResponse> cambiarPassword(
            @AuthenticationPrincipal UsuarioPrincipal principal,
            @Valid @RequestBody CambiarPasswordRequest request) {
        UsuarioAutenticado usuario = principal.usuarioAutenticado();
        passwordService.cambiar(usuario.id(), request);
        return RefreshTokenCookie.respuesta(loginService.nuevaSesion(usuario.id(), usuario.rol()));
    }
}
