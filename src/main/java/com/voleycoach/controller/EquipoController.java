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

import com.voleycoach.dto.EquipoRequest;
import com.voleycoach.dto.EquipoResponse;
import com.voleycoach.dto.EquipoResumenResponse;
import com.voleycoach.dto.JugadoraRequest;
import com.voleycoach.dto.JugadoraResponse;
import com.voleycoach.security.UsuarioPrincipal;
import com.voleycoach.service.EquipoService;

import jakarta.validation.Valid;

// Equipos del usuario autenticado y sus jugadoras. Cualquier rol con sesión.
@RestController
@RequestMapping("/api/equipos")
public class EquipoController {

    private final EquipoService equipoService;

    public EquipoController(EquipoService equipoService) {
        this.equipoService = equipoService;
    }

    // Por nombre, también los archivados. Sin paginar ni filtrar: eso lo hace
    // la web.
    @GetMapping
    public List<EquipoResumenResponse> listar(@AuthenticationPrincipal UsuarioPrincipal principal) {
        return equipoService.listar(usuarioId(principal));
    }

    @GetMapping("/{id}")
    public EquipoResponse ver(@AuthenticationPrincipal UsuarioPrincipal principal, @PathVariable int id) {
        return equipoService.ver(usuarioId(principal), id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public EquipoResponse crear(
            @AuthenticationPrincipal UsuarioPrincipal principal,
            @Valid @RequestBody EquipoRequest request) {
        return equipoService.crear(usuarioId(principal), request);
    }

    @PutMapping("/{id}")
    public EquipoResponse modificar(
            @AuthenticationPrincipal UsuarioPrincipal principal,
            @PathVariable int id,
            @Valid @RequestBody EquipoRequest request) {
        return equipoService.modificar(usuarioId(principal), id, request);
    }

    @PostMapping("/{id}/archivar")
    public EquipoResponse archivar(@AuthenticationPrincipal UsuarioPrincipal principal, @PathVariable int id) {
        return equipoService.cambiarArchivado(usuarioId(principal), id, true);
    }

    @PostMapping("/{id}/desarchivar")
    public EquipoResponse desarchivar(@AuthenticationPrincipal UsuarioPrincipal principal, @PathVariable int id) {
        return equipoService.cambiarArchivado(usuarioId(principal), id, false);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void borrar(@AuthenticationPrincipal UsuarioPrincipal principal, @PathVariable int id) {
        equipoService.borrar(usuarioId(principal), id);
    }

    @PostMapping("/{id}/jugadoras")
    @ResponseStatus(HttpStatus.CREATED)
    public JugadoraResponse crearJugadora(
            @AuthenticationPrincipal UsuarioPrincipal principal,
            @PathVariable int id,
            @Valid @RequestBody JugadoraRequest request) {
        return equipoService.crearJugadora(usuarioId(principal), id, request);
    }

    @PutMapping("/{id}/jugadoras/{jugadoraId}")
    public JugadoraResponse modificarJugadora(
            @AuthenticationPrincipal UsuarioPrincipal principal,
            @PathVariable int id,
            @PathVariable int jugadoraId,
            @Valid @RequestBody JugadoraRequest request) {
        return equipoService.modificarJugadora(usuarioId(principal), id, jugadoraId, request);
    }

    @PostMapping("/{id}/jugadoras/{jugadoraId}/baja")
    public JugadoraResponse darDeBaja(
            @AuthenticationPrincipal UsuarioPrincipal principal,
            @PathVariable int id,
            @PathVariable int jugadoraId) {
        return equipoService.cambiarActiva(usuarioId(principal), id, jugadoraId, false);
    }

    @PostMapping("/{id}/jugadoras/{jugadoraId}/alta")
    public JugadoraResponse darDeAlta(
            @AuthenticationPrincipal UsuarioPrincipal principal,
            @PathVariable int id,
            @PathVariable int jugadoraId) {
        return equipoService.cambiarActiva(usuarioId(principal), id, jugadoraId, true);
    }

    @DeleteMapping("/{id}/jugadoras/{jugadoraId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void borrarJugadora(
            @AuthenticationPrincipal UsuarioPrincipal principal,
            @PathVariable int id,
            @PathVariable int jugadoraId) {
        equipoService.borrarJugadora(usuarioId(principal), id, jugadoraId);
    }

    private static int usuarioId(UsuarioPrincipal principal) {
        return principal.usuarioAutenticado().id();
    }
}
