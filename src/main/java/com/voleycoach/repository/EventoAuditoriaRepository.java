package com.voleycoach.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.voleycoach.model.EventoAuditoria;

public interface EventoAuditoriaRepository
        extends JpaRepository<EventoAuditoria, Integer> {

    // Del más nuevo al más viejo; el id desempata los de la misma fecha.
    List<EventoAuditoria> findAllByOrderByFechaDescIdDesc();
}
