package com.voleycoach.repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.voleycoach.dto.EntrenamientoResumenResponse;
import com.voleycoach.model.Entrenamiento;

// Toda consulta filtra por el dueño, que es el del equipo: un entrenamiento de
// otro usuario no existe para este (diseno.md, sección 6).
public interface EntrenamientoRepository extends JpaRepository<Entrenamiento, Integer> {

    Optional<Entrenamiento> findByIdAndEquipoUsuarioId(int id, int usuarioId);

    boolean existsByEquipoIdAndEquipoUsuarioId(int equipoId, int usuarioId);

    // Entre las dos fechas, inclusive. Con los cancelados; sin hora al final del día.
    @Query("""
            SELECT new com.voleycoach.dto.EntrenamientoResumenResponse(
                e.id, e.equipo.id, e.equipo.nombre, e.fecha, e.hora, e.objetivo, e.estado,
                e.version, e.creadoEn, e.actualizadoEn)
            FROM Entrenamiento e
            WHERE e.equipo.usuario.id = :usuarioId AND e.fecha BETWEEN :desde AND :hasta
            ORDER BY e.fecha, e.hora ASC NULLS LAST, e.id
            """)
    List<EntrenamientoResumenResponse> listarResumenes(
            @Param("usuarioId") int usuarioId,
            @Param("desde") LocalDate desde,
            @Param("hasta") LocalDate hasta);

    // Los bloques los borra la base (ON DELETE CASCADE). Devuelve cuántos
    // entrenamientos borró: 0 si no existe o es de otro usuario.
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            DELETE FROM Entrenamiento e
            WHERE e.id = :id
              AND e.equipo.id IN (SELECT q.id FROM Equipo q WHERE q.usuario.id = :usuarioId)
            """)
    int borrar(@Param("id") int id, @Param("usuarioId") int usuarioId);
}
