package com.voleycoach.init;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import com.voleycoach.model.Rol;
import com.voleycoach.model.Usuario;
import com.voleycoach.repository.UsuarioRepository;
import com.voleycoach.service.PasswordService;
import com.voleycoach.service.excepcion.DatosInvalidosException;

// Crea el primer ADMIN desde ADMIN_EMAIL y ADMIN_PASSWORD si todavía no hay ninguno.
// Nace con cambio de contraseña obligatorio.
@Component
public class PrimerAdmin implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(PrimerAdmin.class);

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final String email;
    private final String password;

    public PrimerAdmin(
            UsuarioRepository usuarioRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.admin.email:}") String email,
            @Value("${app.admin.password:}") String password) {

        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
        this.email = Usuario.normalizarEmail(email);
        this.password = password == null ? "" : password;
    }

    @Override
    public void run(String... args) {

        if (usuarioRepository.existsByRol(Rol.ADMIN)) {
            return;
        }

        if (email.isBlank() || password.isBlank()) {
            log.warn("No se crea el primer ADMIN: faltan ADMIN_EMAIL o ADMIN_PASSWORD");
            return;
        }

        try {
            PasswordService.validar(password);
        } catch (DatosInvalidosException e) {
            log.warn("No se crea el primer ADMIN: ADMIN_PASSWORD no es válida. {}", e.getMessage());
            return;
        }

        if (usuarioRepository.existsByEmail(email)) {
            log.warn("No se crea el primer ADMIN: ya existe un usuario con el email {}", email);
            return;
        }

        Usuario admin = new Usuario(
                "Administrador",
                email,
                passwordEncoder.encode(password),
                Rol.ADMIN,
                true);
        admin.setDebeCambiarPassword(true);
        usuarioRepository.save(admin);

        log.info("Primer ADMIN creado: {}", email);
    }
}
