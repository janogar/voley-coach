package com.voleycoach.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.voleycoach.model.Rol;
import com.voleycoach.model.Usuario;

import jakarta.persistence.LockModeType;

public interface UsuarioRepository
        extends JpaRepository<Usuario, Integer> {

    Optional<Usuario> findByEmail(String email);

    boolean existsByEmail(String email);

    boolean existsByRol(Rol rol);

    // Con bloqueo: los cambios simultáneos a un mismo usuario se ejecutan uno
    // detrás del otro, así no se pierden intentos fallidos ni se pisan
    // columnas. Todo método de servicio que modifique un usuario existente lo
    // carga con uno de estos dos, y tiene que ser la primera lectura de ese
    // usuario en la transacción.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT u FROM Usuario u WHERE u.id = :id")
    Optional<Usuario> buscarParaActualizar(@Param("id") int id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT u FROM Usuario u WHERE u.email = :email")
    Optional<Usuario> buscarParaActualizarPorEmail(@Param("email") String email);
}
