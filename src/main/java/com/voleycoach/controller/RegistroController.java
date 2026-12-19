package com.voleycoach.controller;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.voleycoach.dto.RegistroRequest;
import com.voleycoach.dto.RegistroResponse;
import com.voleycoach.security.UsuarioPrincipal;
import com.voleycoach.service.RegistroService;

import jakarta.validation.Valid;

// Registro de un entrenamiento del usuario autenticado. Cualquier rol con sesión.
@RestController
@RequestMapping("/api/entrenamientos/{id}/registro")
public class RegistroController {

    private final RegistroService registroService;

    public RegistroController(RegistroService registroService) {
        this.registroService = registroService;
    }

    @GetMapping
    public RegistroResponse ver(@AuthenticationPrincipal UsuarioPrincipal principal, @PathVariable int id) {
        return registroService.ver(usuarioId(principal), id);
    }

    @PutMapping
    public RegistroResponse guardar(
            @AuthenticationPrincipal UsuarioPrincipal principal,
            @PathVariable int id,
            @Valid @RequestBody RegistroRequest request) {
        return registroService.guardar(usuarioId(principal), id, request);
    }

    private static int usuarioId(UsuarioPrincipal principal) {
        return principal.usuarioAutenticado().id();
    }
}
