package com.voleycoach.service;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.voleycoach.dto.EquipoRequest;
import com.voleycoach.dto.EquipoResponse;
import com.voleycoach.dto.EquipoResumenResponse;
import com.voleycoach.dto.JugadoraRequest;
import com.voleycoach.dto.JugadoraResponse;
import com.voleycoach.model.Equipo;
import com.voleycoach.model.Jugadora;
import com.voleycoach.repository.EntrenamientoRepository;
import com.voleycoach.repository.EquipoRepository;
import com.voleycoach.repository.JugadoraRepository;
import com.voleycoach.repository.UsuarioRepository;
import com.voleycoach.service.excepcion.ConflictoException;
import com.voleycoach.service.excepcion.RecursoNoEncontradoException;

// Equipos y su plantel. Cada usuario ve y cambia solo los suyos: un equipo de
// otro usuario, o una jugadora de otro equipo, da 404 como si no existiera.
// Sin número de versión: si dos dispositivos cambian lo mismo, queda el último.
@Service
@Transactional
public class EquipoService {

    private static final String CON_ENTRENAMIENTOS =
            "Este equipo tiene entrenamientos y no se puede borrar. Podés archivarlo.";

    private static final String CON_ASIGNACIONES =
            "Esta jugadora está asignada en un entrenamiento y no se puede borrar. Podés darla de baja.";

    private static final String CON_REGISTRO =
            "Esta jugadora tiene asistencia o notas en un entrenamiento y no se puede borrar. Podés darla de baja.";

    private final EquipoRepository equipos;
    private final JugadoraRepository jugadoras;
    private final UsuarioRepository usuarios;
    private final EntrenamientoRepository entrenamientos;

    public EquipoService(
            EquipoRepository equipos,
            JugadoraRepository jugadoras,
            UsuarioRepository usuarios,
            EntrenamientoRepository entrenamientos) {
        this.equipos = equipos;
        this.jugadoras = jugadoras;
        this.usuarios = usuarios;
        this.entrenamientos = entrenamientos;
    }

    @Transactional(readOnly = true)
    public List<EquipoResumenResponse> listar(int usuarioId) {
        return equipos.listarResumenes(usuarioId);
    }

    @Transactional(readOnly = true)
    public EquipoResponse ver(int usuarioId, int id) {
        return conPlantel(usuarioId, buscar(usuarioId, id));
    }

    public EquipoResponse crear(int usuarioId, EquipoRequest request) {
        Equipo equipo = new Equipo(usuarios.getReferenceById(usuarioId), ahora());
        copiarDatos(request, equipo);
        return EquipoResponse.de(equipos.save(equipo), List.of());
    }

    public EquipoResponse modificar(int usuarioId, int id, EquipoRequest request) {
        Equipo equipo = buscar(usuarioId, id);
        copiarDatos(request, equipo);
        return conPlantel(usuarioId, equipo);
    }

    // Archivar y desarchivar (decisión 37). Repetirlo no cambia nada.
    public EquipoResponse cambiarArchivado(int usuarioId, int id, boolean archivado) {
        Equipo equipo = buscar(usuarioId, id);
        equipo.setArchivado(archivado);
        return conPlantel(usuarioId, equipo);
    }

    // Definitivo, con sus jugadoras, y solo si nunca tuvo entrenamientos
    // (decisión 37). Uno ajeno sigue dando 404.
    public void borrar(int usuarioId, int id) {
        if (entrenamientos.existsByEquipoIdAndEquipoUsuarioId(id, usuarioId)) {
            throw new ConflictoException(CON_ENTRENAMIENTOS);
        }
        int borrados;
        try {
            borrados = equipos.borrar(id, usuarioId);
        } catch (DataIntegrityViolationException e) {
            // Un entrenamiento creado justo en el medio: la base lo impide.
            throw new ConflictoException(CON_ENTRENAMIENTOS);
        }
        if (borrados == 0) {
            throw equipoNoEncontrado();
        }
    }

    public JugadoraResponse crearJugadora(int usuarioId, int equipoId, JugadoraRequest request) {
        Jugadora jugadora = new Jugadora(buscar(usuarioId, equipoId), ahora());
        copiarDatos(request, jugadora);
        return JugadoraResponse.de(jugadoras.save(jugadora));
    }

    public JugadoraResponse modificarJugadora(int usuarioId, int equipoId, int id, JugadoraRequest request) {
        Jugadora jugadora = buscarJugadora(usuarioId, equipoId, id);
        copiarDatos(request, jugadora);
        return JugadoraResponse.de(jugadora);
    }

    // Baja y alta (decisión 37). Repetirlo no cambia nada.
    public JugadoraResponse cambiarActiva(int usuarioId, int equipoId, int id, boolean activa) {
        Jugadora jugadora = buscarJugadora(usuarioId, equipoId, id);
        jugadora.setActiva(activa);
        return JugadoraResponse.de(jugadora);
    }

    // Definitivo, y solo si nunca se asignó en un entrenamiento ni tiene
    // asistencia o notas en un registro (decisiones 37 y 57).
    public void borrarJugadora(int usuarioId, int equipoId, int id) {
        Jugadora jugadora = buscarJugadora(usuarioId, equipoId, id);
        if (jugadoras.estaAsignada(id, equipoId, usuarioId)) {
            throw new ConflictoException(CON_ASIGNACIONES);
        }
        if (jugadoras.tieneRegistro(id, equipoId, usuarioId)) {
            throw new ConflictoException(CON_REGISTRO);
        }
        try {
            jugadoras.delete(jugadora);
            jugadoras.flush();
        } catch (DataIntegrityViolationException e) {
            // Una asignación o registro creado justo en el medio: la base lo impide.
            String mensaje = e.getMessage();
            throw new ConflictoException(
                    mensaje != null && mensaje.contains("registro_jugadora") ? CON_REGISTRO : CON_ASIGNACIONES);
        }
    }

    private Equipo buscar(int usuarioId, int id) {
        return equipos.findByIdAndUsuarioId(id, usuarioId).orElseThrow(EquipoService::equipoNoEncontrado);
    }

    private Jugadora buscarJugadora(int usuarioId, int equipoId, int id) {
        return jugadoras.findByIdAndEquipoIdAndEquipoUsuarioId(id, equipoId, usuarioId)
                .orElseThrow(() -> new RecursoNoEncontradoException("Jugadora no encontrada"));
    }

    private static RecursoNoEncontradoException equipoNoEncontrado() {
        return new RecursoNoEncontradoException("Equipo no encontrado");
    }

    private EquipoResponse conPlantel(int usuarioId, Equipo equipo) {
        return EquipoResponse.de(equipo, jugadoras.listarPlantel(equipo.getId(), usuarioId));
    }

    private static void copiarDatos(EquipoRequest request, Equipo equipo) {
        equipo.setNombre(request.nombre());
        equipo.setCategoria(request.categoria());
        equipo.setTemporada(request.temporada());
    }

    private static void copiarDatos(JugadoraRequest request, Jugadora jugadora) {
        jugadora.setNombre(request.nombre());
        jugadora.setNumero(request.numero());
        jugadora.setPuesto(request.puesto());
    }

    // En microsegundos, como los guarda PostgreSQL: la respuesta muestra lo
    // mismo que después devuelve el GET.
    private static Instant ahora() {
        return Instant.now().truncatedTo(ChronoUnit.MICROS);
    }
}
