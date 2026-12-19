package com.voleycoach.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.voleycoach.model.Jugadora;

// Toda consulta filtra por el equipo y por su dueño.
public interface JugadoraRepository extends JpaRepository<Jugadora, Integer> {

    Optional<Jugadora> findByIdAndEquipoIdAndEquipoUsuarioId(int id, int equipoId, int usuarioId);

    @Query("""
            SELECT j FROM Jugadora j
            WHERE j.equipo.id = :equipoId AND j.equipo.usuario.id = :usuarioId
            ORDER BY LOWER(j.nombre), j.id
            """)
    List<Jugadora> listarPlantel(@Param("equipoId") int equipoId, @Param("usuarioId") int usuarioId);

    // Si la jugadora está asignada en algún bloque, de un entrenamiento
    // planificado, realizado o cancelado.
    @Query("""
            SELECT COUNT(b) > 0 FROM Bloque b JOIN b.asignaciones j
            WHERE j.id = :id AND j.equipo.id = :equipoId AND j.equipo.usuario.id = :usuarioId
            """)
    boolean estaAsignada(@Param("id") int id, @Param("equipoId") int equipoId, @Param("usuarioId") int usuarioId);

    // Si la jugadora tiene asistencia o nota en algún registro.
    @Query("""
            SELECT COUNT(r) > 0 FROM Registro r JOIN r.jugadoras j
            WHERE KEY(j) = :id
              AND r.entrenamiento.equipo.id = :equipoId
              AND r.entrenamiento.equipo.usuario.id = :usuarioId
            """)
    boolean tieneRegistro(@Param("id") int id, @Param("equipoId") int equipoId, @Param("usuarioId") int usuarioId);
}
