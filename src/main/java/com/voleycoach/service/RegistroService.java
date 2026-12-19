package com.voleycoach.service;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.voleycoach.dto.RegistroBloqueRequest;
import com.voleycoach.dto.RegistroBloqueResponse;
import com.voleycoach.dto.RegistroJugadoraRequest;
import com.voleycoach.dto.RegistroJugadoraResponse;
import com.voleycoach.dto.RegistroRequest;
import com.voleycoach.dto.RegistroResponse;
import com.voleycoach.model.Bloque;
import com.voleycoach.model.Entrenamiento;
import com.voleycoach.model.EstadoEntrenamiento;
import com.voleycoach.model.Jugadora;
import com.voleycoach.model.Registro;
import com.voleycoach.model.RegistroBloque;
import com.voleycoach.model.RegistroJugadora;
import com.voleycoach.repository.EntrenamientoRepository;
import com.voleycoach.repository.JugadoraRepository;
import com.voleycoach.repository.RegistroRepository;
import com.voleycoach.service.excepcion.ConflictoException;
import com.voleycoach.service.excepcion.DatosInvalidosException;
import com.voleycoach.service.excepcion.RecursoNoEncontradoException;

// Registro de un entrenamiento: qué se hizo en cada bloque, asistencia, notas y
// cierre como realizado (decisiones 11, 53, 55, 56, 57 y 60). Cada usuario ve y
// cambia solo los suyos: un entrenamiento de otro usuario da 404.
@Service
@Transactional
public class RegistroService {

    private static final String VERSION_VIEJA =
            "Este registro se guardó desde otro lado. Recargalo para ver los últimos cambios.";

    private static final String CANCELADO =
            "Este entrenamiento está cancelado y no se puede registrar.";

    private final EntrenamientoRepository entrenamientos;
    private final RegistroRepository registros;
    private final JugadoraRepository jugadoras;

    public RegistroService(
            EntrenamientoRepository entrenamientos,
            RegistroRepository registros,
            JugadoraRepository jugadoras) {
        this.entrenamientos = entrenamientos;
        this.registros = registros;
        this.jugadoras = jugadoras;
    }

    @Transactional(readOnly = true)
    public RegistroResponse ver(int usuarioId, int entrenamientoId) {
        Entrenamiento entrenamiento = buscarEntrenamiento(usuarioId, entrenamientoId);
        Registro registro = registros.findByEntrenamientoIdAndEntrenamientoEquipoUsuarioId(entrenamientoId, usuarioId)
                .orElse(null);
        List<Jugadora> plantel = jugadoras.listarPlantel(entrenamiento.getEquipo().getId(), usuarioId);
        return armarRespuesta(entrenamiento, registro, plantel);
    }

    // Guarda el registro completo y el estado realizado/planificado en una sola
    // transacción. version es null la primera vez; si no coincide (o se creó
    // antes desde otro dispositivo), 409 sin pisar nada.
    public RegistroResponse guardar(int usuarioId, int entrenamientoId, RegistroRequest request) {
        Entrenamiento entrenamiento = buscarEntrenamiento(usuarioId, entrenamientoId);
        if (entrenamiento.getEstado() == EstadoEntrenamiento.CANCELADO) {
            throw new ConflictoException(CANCELADO);
        }
        Registro existente = registros.findByEntrenamientoIdAndEntrenamientoEquipoUsuarioId(entrenamientoId, usuarioId)
                .orElse(null);
        if ((existente == null && request.version() != null)
                || (existente != null && !Objects.equals(existente.getVersion(), request.version()))) {
            throw new ConflictoException(VERSION_VIEJA);
        }

        // Se valida todo antes de mutar cualquier entidad: en producción una
        // excepción revierte la transacción, pero en los tests es compartida.
        Map<Integer, RegistroBloque> bloquesValidados = resolverBloques(entrenamiento, request.bloques());
        List<Jugadora> plantel = jugadoras.listarPlantel(entrenamiento.getEquipo().getId(), usuarioId);
        Map<Integer, RegistroJugadora> jugadorasValidadas = resolverJugadoras(plantel, request.jugadoras());

        Instant ahora = ahora();
        EstadoEntrenamiento nuevoEstado = request.realizado()
                ? EstadoEntrenamiento.REALIZADO
                : EstadoEntrenamiento.PLANIFICADO;
        if (entrenamiento.getEstado() != nuevoEstado) {
            entrenamiento.setEstado(nuevoEstado);
            entrenamiento.setActualizadoEn(ahora);
        }

        Registro guardado;
        if (existente == null) {
            Registro nuevo = new Registro(entrenamiento, ahora);
            nuevo.setNotaGeneral(request.notaGeneral());
            nuevo.setBloques(bloquesValidados);
            nuevo.setJugadoras(jugadorasValidadas);
            try {
                guardado = registros.saveAndFlush(nuevo);
            } catch (DataIntegrityViolationException | ObjectOptimisticLockingFailureException e) {
                throw new ConflictoException(VERSION_VIEJA);
            }
        } else {
            existente.setNotaGeneral(request.notaGeneral());
            existente.setBloques(bloquesValidados);
            existente.setJugadoras(jugadorasValidadas);
            // Avanzar actualizadoEn asegura que Hibernate siempre marque dirty a
            // Registro y suba su versión aunque solo cambien bloques o jugadoras
            // (o dos guardados ocurran en el mismo microsegundo).
            Instant anterior = existente.getActualizadoEn();
            existente.setActualizadoEn(ahora.isAfter(anterior) ? ahora : anterior.plus(1, ChronoUnit.MICROS));
            try {
                registros.flush();
            } catch (ObjectOptimisticLockingFailureException e) {
                throw new ConflictoException(VERSION_VIEJA);
            }
            guardado = existente;
        }
        return armarRespuesta(entrenamiento, guardado, plantel);
    }

    // Valida que no haya bloqueId repetidos e ignora los que ya no están en el entrenamiento.
    private static Map<Integer, RegistroBloque> resolverBloques(
            Entrenamiento entrenamiento, List<RegistroBloqueRequest> pedidos) {
        Set<Integer> delEntrenamiento = new HashSet<>();
        for (Bloque bloque : entrenamiento.getBloques()) {
            delEntrenamiento.add(bloque.getId());
        }
        Set<Integer> vistos = new HashSet<>();
        Map<Integer, RegistroBloque> resultado = new HashMap<>();
        for (RegistroBloqueRequest pedido : pedidos) {
            if (!vistos.add(pedido.bloqueId())) {
                throw new DatosInvalidosException("Un bloque aparece más de una vez.");
            }
            if (delEntrenamiento.contains(pedido.bloqueId())) {
                resultado.put(pedido.bloqueId(), new RegistroBloque(pedido.hecho(), pedido.minutosReales()));
            }
        }
        return resultado;
    }

    // Valida que no haya jugadoraId repetidos, ignora las que no son del equipo y
    // omite las que no tienen asistencia ni nota para no dejar fila.
    private static Map<Integer, RegistroJugadora> resolverJugadoras(
            List<Jugadora> plantel, List<RegistroJugadoraRequest> pedidas) {
        Set<Integer> delEquipo = new HashSet<>();
        for (Jugadora jugadora : plantel) {
            delEquipo.add(jugadora.getId());
        }
        Set<Integer> vistas = new HashSet<>();
        Map<Integer, RegistroJugadora> resultado = new HashMap<>();
        for (RegistroJugadoraRequest pedida : pedidas) {
            if (!vistas.add(pedida.jugadoraId())) {
                throw new DatosInvalidosException("Una jugadora aparece más de una vez.");
            }
            if (delEquipo.contains(pedida.jugadoraId())
                    && (pedida.asistencia() != null || pedida.nota() != null)) {
                resultado.put(pedida.jugadoraId(), new RegistroJugadora(pedida.asistencia(), pedida.nota()));
            }
        }
        return resultado;
    }

    private static RegistroResponse armarRespuesta(
            Entrenamiento entrenamiento, Registro registro, List<Jugadora> plantel) {
        Map<Integer, RegistroBloque> bloquesGuardados = registro == null ? Map.of() : registro.getBloques();
        Map<Integer, RegistroJugadora> jugadorasGuardadas = registro == null ? Map.of() : registro.getJugadoras();

        List<RegistroBloqueResponse> bloques = new ArrayList<>();
        for (Bloque bloque : entrenamiento.getBloques()) {
            RegistroBloque dato = bloquesGuardados.get(bloque.getId());
            bloques.add(new RegistroBloqueResponse(
                    bloque.getId(),
                    bloque.getTipo(),
                    bloque.getTitulo(),
                    bloque.getDuracionMinutos(),
                    dato == null || dato.isHecho(),
                    dato == null ? null : dato.getMinutosReales()));
        }

        List<RegistroJugadoraResponse> jugadorasResp = new ArrayList<>();
        for (Jugadora jugadora : plantel) {
            RegistroJugadora dato = jugadorasGuardadas.get(jugadora.getId());
            if (jugadora.isActiva() || dato != null) {
                jugadorasResp.add(new RegistroJugadoraResponse(
                        jugadora.getId(),
                        jugadora.getNombre(),
                        jugadora.getNumero(),
                        jugadora.getPuesto(),
                        jugadora.isActiva(),
                        dato == null ? null : dato.getAsistencia(),
                        dato == null ? null : dato.getNota()));
            }
        }

        return new RegistroResponse(
                entrenamiento.getId(),
                entrenamiento.getEquipo().getId(),
                entrenamiento.getEquipo().getNombre(),
                entrenamiento.getFecha(),
                entrenamiento.getHora(),
                entrenamiento.getObjetivo(),
                entrenamiento.getEstado(),
                registro == null ? null : registro.getNotaGeneral(),
                registro == null ? null : registro.getVersion(),
                registro == null ? null : registro.getCreadoEn(),
                registro == null ? null : registro.getActualizadoEn(),
                bloques,
                jugadorasResp);
    }

    private Entrenamiento buscarEntrenamiento(int usuarioId, int id) {
        return entrenamientos.findByIdAndEquipoUsuarioId(id, usuarioId)
                .orElseThrow(() -> new RecursoNoEncontradoException("Entrenamiento no encontrado"));
    }

    // En microsegundos, como los guarda PostgreSQL: la respuesta muestra lo
    // mismo que después devuelve el GET.
    private static Instant ahora() {
        return Instant.now().truncatedTo(ChronoUnit.MICROS);
    }
}
