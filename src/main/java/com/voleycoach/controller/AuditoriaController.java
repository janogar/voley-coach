package com.voleycoach.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.voleycoach.dto.EventoAuditoriaResponse;
import com.voleycoach.service.AuditoriaService;

// Solo ADMIN: lo controla SecurityConfig.
@RestController
@RequestMapping("/api/auditoria")
public class AuditoriaController {

    private final AuditoriaService auditoriaService;

    public AuditoriaController(AuditoriaService auditoriaService) {
        this.auditoriaService = auditoriaService;
    }

    // Del más nuevo al más viejo.
    @GetMapping
    public List<EventoAuditoriaResponse> listar() {
        return auditoriaService.listar();
    }
}
