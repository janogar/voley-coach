package com.voleycoach.repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.voleycoach.model.RefreshToken;

import jakarta.persistence.LockModeType;

public interface RefreshTokenRepository
        extends JpaRepository<RefreshToken, Integer> {

    // Con bloqueo: dos renovaciones simultáneas del mismo token se ejecutan una
    // detrás de la otra.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<RefreshToken> findByTokenHash(String tokenHash);

    // Solo el id, sin bloqueo y sin cargar el token: sirve para bloquear antes
    // al usuario, en el mismo orden que los demás (ver RefreshTokenService.rotar).
    @Query("SELECT t.usuario.id FROM RefreshToken t WHERE t.tokenHash = :tokenHash")
    Optional<Integer> buscarUsuarioId(@Param("tokenHash") String tokenHash);

    List<RefreshToken> findByUsuarioId(int usuarioId);

    // Revoca todos los que no están revocados, también los ya reemplazados: así
    // el margen de 60 segundos no revive una sesión cerrada.
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("UPDATE RefreshToken t SET t.revocadoEn = :ahora WHERE t.usuario.id = :usuarioId AND t.revocadoEn IS NULL")
    int revocarTodosDelUsuario(@Param("usuarioId") int usuarioId, @Param("ahora") Instant ahora);

    // Borra los vencidos o revocados; los reemplazados todavía vigentes sin
    // revocar quedan para detectar reutilización (decisiones 19 y 62).
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("DELETE FROM RefreshToken t WHERE t.venceEn <= :ahora OR t.revocadoEn IS NOT NULL")
    int borrarVencidosORevocados(@Param("ahora") Instant ahora);
}
