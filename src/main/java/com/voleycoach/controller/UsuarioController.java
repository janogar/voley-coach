package com.voleycoach.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.voleycoach.dto.CrearUsuarioRequest;
import com.voleycoach.dto.ResetPasswordRequest;
import com.voleycoach.dto.UsuarioResponse;
import com.voleycoach.security.UsuarioPrincipal;
import com.voleycoach.service.BloqueoService;
import com.voleycoach.service.PasswordService;
import com.voleycoach.service.UsuarioService;

import jakarta.validation.Valid;

// Administración de usuarios. Solo ADMIN: lo controla SecurityConfig.
@RestController
@RequestMapping("/api/usuarios")
public class UsuarioController {

    private final UsuarioService usuarioService;
    private final PasswordService passwordService;
    private final BloqueoService bloqueoService;

    public UsuarioController(
            UsuarioService usuarioService,
            PasswordService passwordService,
            BloqueoService bloqueoService) {
        this.usuarioService = usuarioService;
        this.passwordService = passwordService;
        this.bloqueoService = bloqueoService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public UsuarioResponse crear(
            @AuthenticationPrincipal UsuarioPrincipal principal,
            @Valid @RequestBody CrearUsuarioRequest request) {
        return usuarioService.crear(principal.usuarioAutenticado().id(), request);
    }

    @GetMapping
    public List<UsuarioResponse> listar() {
        return usuarioService.listar();
    }

    @PostMapping("/{id}/reset-password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void resetearPassword(
            @AuthenticationPrincipal UsuarioPrincipal principal,
            @PathVariable int id,
            @Valid @RequestBody ResetPasswordRequest request) {
        passwordService.resetear(principal.usuarioAutenticado().id(), id, request);
    }

    @PostMapping("/{id}/bloquear")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void bloquear(@AuthenticationPrincipal UsuarioPrincipal principal, @PathVariable int id) {
        bloqueoService.bloquear(principal.usuarioAutenticado().id(), id);
    }

    @PostMapping("/{id}/desbloquear")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void desbloquear(@AuthenticationPrincipal UsuarioPrincipal principal, @PathVariable int id) {
        bloqueoService.desbloquear(principal.usuarioAutenticado().id(), id);
    }
}
