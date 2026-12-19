package com.voleycoach.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.voleycoach.model.Registro;

// Toda consulta filtra por el dueño del equipo del entrenamiento: un registro
// de otro usuario no existe para este (diseno.md, sección 6).
public interface RegistroRepository extends JpaRepository<Registro, Integer> {

    Optional<Registro> findByEntrenamientoIdAndEntrenamientoEquipoUsuarioId(int entrenamientoId, int usuarioId);
}
