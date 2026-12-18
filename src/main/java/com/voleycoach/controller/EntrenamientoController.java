package com.voleycoach.controller;

import java.time.LocalDate;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.voleycoach.dto.EntrenamientoCambioRequest;
import com.voleycoach.dto.EntrenamientoDuplicarRequest;
import com.voleycoach.dto.EntrenamientoRequest;
import com.voleycoach.dto.EntrenamientoResponse;
import com.voleycoach.dto.EntrenamientoResumenResponse;
import com.voleycoach.dto.VersionRequest;
import com.voleycoach.model.EstadoEntrenamiento;
import com.voleycoach.security.UsuarioPrincipal;
import com.voleycoach.service.EntrenamientoService;

import jakarta.validation.Valid;

// Entrenamientos de los equipos del usuario autenticado. Cualquier rol con sesión.
@RestController
@RequestMapping("/api/entrenamientos")
public class EntrenamientoController {

    private final EntrenamientoService entrenamientoService;

    public EntrenamientoController(EntrenamientoService entrenamientoService) {
        this.entrenamientoService = entrenamientoService;
    }

    // Entre dos fechas (AAAA-MM-DD), inclusive, sin los bloques.
    @GetMapping
    public List<EntrenamientoResumenResponse> listar(
            @AuthenticationPrincipal UsuarioPrincipal principal,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta) {
        return entrenamientoService.listar(usuarioId(principal), desde, hasta);
    }

    @GetMapping("/{id}")
    public EntrenamientoResponse ver(@AuthenticationPrincipal UsuarioPrincipal principal, @PathVariable int id) {
        return entrenamientoService.ver(usuarioId(principal), id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public EntrenamientoResponse crear(
            @AuthenticationPrincipal UsuarioPrincipal principal,
            @Valid @RequestBody EntrenamientoRequest request) {
        return entrenamientoService.crear(usuarioId(principal), request);
    }

    @PutMapping("/{id}")
    public EntrenamientoResponse modificar(
            @AuthenticationPrincipal UsuarioPrincipal principal,
            @PathVariable int id,
            @Valid @RequestBody EntrenamientoCambioRequest request) {
        return entrenamientoService.modificar(usuarioId(principal), id, request);
    }

    @PostMapping("/{id}/bloques/{bloqueId}/actualizar")
    public EntrenamientoResponse actualizarBloque(
            @AuthenticationPrincipal UsuarioPrincipal principal,
            @PathVariable int id,
            @PathVariable int bloqueId,
            @Valid @RequestBody VersionRequest request) {
        return entrenamientoService.actualizarBloque(usuarioId(principal), id, bloqueId, request.version());
    }

    @PostMapping("/{id}/duplicar")
    @ResponseStatus(HttpStatus.CREATED)
    public EntrenamientoResponse duplicar(
            @AuthenticationPrincipal UsuarioPrincipal principal,
            @PathVariable int id,
            @Valid @RequestBody EntrenamientoDuplicarRequest request) {
        return entrenamientoService.duplicar(usuarioId(principal), id, request);
    }

    @PostMapping("/{id}/cancelar")
    public EntrenamientoResponse cancelar(@AuthenticationPrincipal UsuarioPrincipal principal, @PathVariable int id) {
        return entrenamientoService.cambiarEstado(usuarioId(principal), id, EstadoEntrenamiento.CANCELADO);
    }

    @PostMapping("/{id}/reactivar")
    public EntrenamientoResponse reactivar(@AuthenticationPrincipal UsuarioPrincipal principal, @PathVariable int id) {
        return entrenamientoService.cambiarEstado(usuarioId(principal), id, EstadoEntrenamiento.PLANIFICADO);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void borrar(@AuthenticationPrincipal UsuarioPrincipal principal, @PathVariable int id) {
        entrenamientoService.borrar(usuarioId(principal), id);
    }

    private static int usuarioId(UsuarioPrincipal principal) {
        return principal.usuarioAutenticado().id();
    }
}
