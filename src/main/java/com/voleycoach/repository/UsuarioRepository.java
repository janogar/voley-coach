package com.voleycoach.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.voleycoach.model.Rol;
import com.voleycoach.model.Usuario;

public interface UsuarioRepository
        extends JpaRepository<Usuario, Integer> {

    Optional<Usuario> findByEmail(String email);

    boolean existsByEmail(String email);

    boolean existsByRol(Rol rol);
}
