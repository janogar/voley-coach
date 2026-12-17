package com.voleycoach.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.voleycoach.dto.EjercicioRequest;
import com.voleycoach.dto.EjercicioResponse;
import com.voleycoach.dto.EjercicioResumenResponse;
import com.voleycoach.security.UsuarioPrincipal;
import com.voleycoach.service.EjercicioService;

import jakarta.validation.Valid;

// Biblioteca de ejercicios del usuario autenticado. Cualquier rol con sesión.
@RestController
@RequestMapping("/api/ejercicios")
public class EjercicioController {

    private final EjercicioService ejercicioService;

    public EjercicioController(EjercicioService ejercicioService) {
        this.ejercicioService = ejercicioService;
    }

    // Del último cambio al más viejo, sin el dibujo. Sin paginar ni filtrar:
    // eso lo hace la web.
    @GetMapping
    public List<EjercicioResumenResponse> listar(@AuthenticationPrincipal UsuarioPrincipal principal) {
        return ejercicioService.listar(usuarioId(principal));
    }

    @GetMapping("/{id}")
    public EjercicioResponse ver(@AuthenticationPrincipal UsuarioPrincipal principal, @PathVariable int id) {
        return ejercicioService.ver(usuarioId(principal), id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public EjercicioResponse crear(
            @AuthenticationPrincipal UsuarioPrincipal principal,
            @Valid @RequestBody EjercicioRequest request) {
        return ejercicioService.crear(usuarioId(principal), request);
    }

    @PutMapping("/{id}")
    public EjercicioResponse modificar(
            @AuthenticationPrincipal UsuarioPrincipal principal,
            @PathVariable int id,
            @Valid @RequestBody EjercicioRequest request) {
        return ejercicioService.modificar(usuarioId(principal), id, request);
    }

    @PostMapping("/{id}/duplicar")
    @ResponseStatus(HttpStatus.CREATED)
    public EjercicioResponse duplicar(@AuthenticationPrincipal UsuarioPrincipal principal, @PathVariable int id) {
        return ejercicioService.duplicar(usuarioId(principal), id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void borrar(@AuthenticationPrincipal UsuarioPrincipal principal, @PathVariable int id) {
        ejercicioService.borrar(usuarioId(principal), id);
    }

    private static int usuarioId(UsuarioPrincipal principal) {
        return principal.usuarioAutenticado().id();
    }
}
