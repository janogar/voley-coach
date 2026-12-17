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

    List<RefreshToken> findByUsuarioId(int usuarioId);

    // Revoca todos los que no están revocados, también los ya reemplazados: así
    // el margen de 60 segundos no revive una sesión cerrada.
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("UPDATE RefreshToken t SET t.revocadoEn = :ahora WHERE t.usuario.id = :usuarioId AND t.revocadoEn IS NULL")
    int revocarTodosDelUsuario(@Param("usuarioId") int usuarioId, @Param("ahora") Instant ahora);
}
