package com.voleycoach.service;

import java.util.List;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.voleycoach.dto.CrearUsuarioRequest;
import com.voleycoach.dto.UsuarioResponse;
import com.voleycoach.model.Rol;
import com.voleycoach.model.TipoEventoAuditoria;
import com.voleycoach.model.Usuario;
import com.voleycoach.repository.UsuarioRepository;
import com.voleycoach.service.excepcion.ConflictoException;

// Alta y lista de usuarios. Los crea el administrador, siempre COACH y con
// contraseña temporal (decisiones 18 y 24).
@Service
@Transactional
public class UsuarioService {

    private static final String EMAIL_REPETIDO = "A user with that email already exists.";

    private final UsuarioRepository usuarios;
    private final PasswordEncoder passwordEncoder;
    private final AuditoriaService auditoria;

    public UsuarioService(
            UsuarioRepository usuarios,
            PasswordEncoder passwordEncoder,
            AuditoriaService auditoria) {
        this.usuarios = usuarios;
        this.passwordEncoder = passwordEncoder;
        this.auditoria = auditoria;
    }

    public UsuarioResponse crear(int adminId, CrearUsuarioRequest request) {
        PasswordService.validar(request.password());
        if (usuarios.existsByEmail(request.email())) {
            throw new ConflictoException(EMAIL_REPETIDO);
        }
        Usuario usuario = new Usuario(
                request.nombre().trim(),
                request.email(),
                passwordEncoder.encode(request.password()),
                Rol.COACH,
                true);
        usuario.setApellido(request.apellido().trim());
        usuario.setDebeCambiarPassword(true);
        try {
            usuarios.saveAndFlush(usuario);
        } catch (DataIntegrityViolationException e) {
            // Dos altas simultáneas con el mismo email: el índice único frena la segunda.
            throw new ConflictoException(EMAIL_REPETIDO);
        }
        auditoria.registrar(TipoEventoAuditoria.ALTA_USUARIO, adminId, usuario.getId(), null);
        return UsuarioResponse.de(usuario);
    }

    @Transactional(readOnly = true)
    public List<UsuarioResponse> listar() {
        return usuarios.findAll(Sort.by("id")).stream().map(UsuarioResponse::de).toList();
    }
}
