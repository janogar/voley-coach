package com.voleycoach.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.voleycoach.dto.EquipoResumenResponse;
import com.voleycoach.model.Equipo;

// Toda consulta filtra por el dueño: un equipo de otro usuario no existe para
// este (diseno.md, sección 6).
public interface EquipoRepository extends JpaRepository<Equipo, Integer> {

    Optional<Equipo> findByIdAndUsuarioId(int id, int usuarioId);

    @Query("""
            SELECT new com.voleycoach.dto.EquipoResumenResponse(
                e.id, e.nombre, e.categoria, e.temporada, e.archivado, e.creadoEn,
                (SELECT COUNT(j) FROM Jugadora j WHERE j.equipo = e AND j.activa = true))
            FROM Equipo e
            WHERE e.usuario.id = :usuarioId
            ORDER BY LOWER(e.nombre), e.id
            """)
    List<EquipoResumenResponse> listarResumenes(@Param("usuarioId") int usuarioId);

    // Las jugadoras las borra la base (ON DELETE CASCADE). Devuelve cuántos
    // equipos borró: 0 si no existe o es de otro usuario.
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("DELETE FROM Equipo e WHERE e.id = :id AND e.usuario.id = :usuarioId")
    int borrar(@Param("id") int id, @Param("usuarioId") int usuarioId);
}
