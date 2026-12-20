package com.voleycoach.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.voleycoach.dto.EjercicioResumenResponse;
import com.voleycoach.model.Ejercicio;

// Toda consulta filtra por el dueño: un ejercicio de otro usuario no existe
// para este (diseno.md, sección 6).
public interface EjercicioRepository extends JpaRepository<Ejercicio, Integer> {

    Optional<Ejercicio> findByIdAndUsuarioId(int id, int usuarioId);

    // Sin el dibujo completo, que puede pesar hasta 512 KB por ejercicio; solo su miniatura.
    @Query("""
            SELECT new com.voleycoach.dto.EjercicioResumenResponse(
                e.id, e.nombre, e.objetivo, e.descripcion, e.nivel, e.duracionMinutos,
                e.etiquetas, e.cantidadJugadoras, e.materiales, e.version, e.creadoEn, e.actualizadoEn,
                e.miniatura)
            FROM Ejercicio e
            WHERE e.usuario.id = :usuarioId
            ORDER BY e.actualizadoEn DESC, e.id DESC
            """)
    List<EjercicioResumenResponse> listarResumenes(@Param("usuarioId") int usuarioId);
}
