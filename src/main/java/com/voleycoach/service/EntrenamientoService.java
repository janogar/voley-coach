package com.voleycoach.service;

import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.voleycoach.dto.BloqueRequest;
import com.voleycoach.dto.EjercicioCopia;
import com.voleycoach.dto.EntrenamientoCambioRequest;
import com.voleycoach.dto.EntrenamientoDuplicarRequest;
import com.voleycoach.dto.EntrenamientoRequest;
import com.voleycoach.dto.EntrenamientoResponse;
import com.voleycoach.dto.EntrenamientoResumenResponse;
import com.voleycoach.model.Bloque;
import com.voleycoach.model.Ejercicio;
import com.voleycoach.model.Entrenamiento;
import com.voleycoach.model.Equipo;
import com.voleycoach.model.EstadoEntrenamiento;
import com.voleycoach.model.TipoBloque;
import com.voleycoach.repository.EjercicioRepository;
import com.voleycoach.repository.EntrenamientoRepository;
import com.voleycoach.repository.EquipoRepository;
import com.voleycoach.service.excepcion.ConflictoException;
import com.voleycoach.service.excepcion.DatosInvalidosException;
import com.voleycoach.service.excepcion.RecursoNoEncontradoException;

import tools.jackson.databind.json.JsonMapper;

// Entrenamientos de los equipos del usuario y sus bloques. Cada usuario ve y
// cambia solo los suyos: uno de otro usuario da 404, igual que uno que no
// existe. Un bloque guarda su propia copia del ejercicio (decisión 40).
@Service
@Transactional
public class EntrenamientoService {

    private static final String VERSION_VIEJA =
            "Este entrenamiento se guardó desde otro lado. Recargalo para ver los últimos cambios.";

    private final EntrenamientoRepository entrenamientos;
    private final EquipoRepository equipos;
    private final EjercicioRepository ejercicios;
    private final JsonMapper jsonMapper;

    public EntrenamientoService(
            EntrenamientoRepository entrenamientos,
            EquipoRepository equipos,
            EjercicioRepository ejercicios,
            JsonMapper jsonMapper) {
        this.entrenamientos = entrenamientos;
        this.equipos = equipos;
        this.ejercicios = ejercicios;
        this.jsonMapper = jsonMapper;
    }

    @Transactional(readOnly = true)
    public List<EntrenamientoResumenResponse> listar(int usuarioId, LocalDate desde, LocalDate hasta) {
        return entrenamientos.listarResumenes(usuarioId, desde, hasta);
    }

    @Transactional(readOnly = true)
    public EntrenamientoResponse ver(int usuarioId, int id) {
        return EntrenamientoResponse.de(buscar(usuarioId, id));
    }

    // Se crea PLANIFICADO y sin bloques.
    public EntrenamientoResponse crear(int usuarioId, EntrenamientoRequest request) {
        Equipo equipo = buscarEquipo(usuarioId, request.equipoId());
        Entrenamiento entrenamiento = new Entrenamiento(equipo, request.fecha(), ahora());
        entrenamiento.setHora(request.hora());
        entrenamiento.setObjetivo(request.objetivo());
        return EntrenamientoResponse.de(entrenamientos.saveAndFlush(entrenamiento));
    }

    // Guarda todo junto, con los bloques en el orden recibido (decisión 34).
    // Con una versión distinta de la guardada, 409. Los bloques que no vienen
    // en la lista se borran.
    public EntrenamientoResponse modificar(int usuarioId, int id, EntrenamientoCambioRequest request) {
        Entrenamiento entrenamiento = buscar(usuarioId, id);
        controlarVersion(entrenamiento, request.version());
        // Se valida todo antes de tocar un bloque existente: en producción una
        // excepción revierte la transacción, pero en los tests es compartida.
        List<Pedido> pedidos = resolver(usuarioId, entrenamiento, request.bloques());
        List<Bloque> nuevos = new ArrayList<>();
        for (Pedido pedido : pedidos) {
            nuevos.add(aplicar(entrenamiento, pedido));
        }
        entrenamiento.setFecha(request.fecha());
        entrenamiento.setHora(request.hora());
        entrenamiento.setObjetivo(request.objetivo());
        entrenamiento.setBloques(nuevos);
        entrenamiento.setActualizadoEn(ahora());
        guardar();
        return EntrenamientoResponse.de(entrenamiento);
    }

    // "Actualizar desde la biblioteca" (decisión 40): reemplaza título y copia
    // por los del ejercicio de hoy; conserva duración y notas.
    // Un bloque que no se puede actualizar da 400 y no 409 a propósito: la web
    // usa el 409 solo para "guardado desde otro lado".
    public EntrenamientoResponse actualizarBloque(int usuarioId, int id, int bloqueId, int version) {
        Entrenamiento entrenamiento = buscar(usuarioId, id);
        controlarVersion(entrenamiento, version);
        Bloque bloque = buscarBloque(entrenamiento, bloqueId);
        if (bloque.getTipo() == TipoBloque.LIBRE) {
            throw new DatosInvalidosException("Un bloque libre no viene de la biblioteca: no hay nada que actualizar.");
        }
        Ejercicio ejercicio = bloque.getEjercicioId() == null
                ? null
                : ejercicios.findByIdAndUsuarioId(bloque.getEjercicioId(), usuarioId).orElse(null);
        if (ejercicio == null) {
            throw new DatosInvalidosException(
                    "El ejercicio de este bloque ya no está en la biblioteca: se queda con su copia.");
        }
        bloque.setEjercicio(ejercicio.getNombre(), copiaDe(ejercicio));
        entrenamiento.setActualizadoEn(ahora());
        guardar();
        return EntrenamientoResponse.de(entrenamiento);
    }

    // Al equipo y la fecha elegidos, con la misma hora y objetivo y una copia
    // de los bloques (decisión 42). Siempre queda PLANIFICADO.
    public EntrenamientoResponse duplicar(int usuarioId, int id, EntrenamientoDuplicarRequest request) {
        Entrenamiento original = buscar(usuarioId, id);
        Equipo equipo = buscarEquipo(usuarioId, request.equipoId());
        Entrenamiento copia = new Entrenamiento(equipo, request.fecha(), ahora());
        copia.setHora(original.getHora());
        copia.setObjetivo(original.getObjetivo());
        copia.setBloques(original.getBloques().stream().map(b -> b.copiaPara(copia)).toList());
        return EntrenamientoResponse.de(entrenamientos.saveAndFlush(copia));
    }

    // Cancelar y reactivar. Repetirlo no cambia nada, ni la versión.
    public EntrenamientoResponse cambiarEstado(int usuarioId, int id, EstadoEntrenamiento estado) {
        Entrenamiento entrenamiento = buscar(usuarioId, id);
        if (entrenamiento.getEstado() != estado) {
            entrenamiento.setEstado(estado);
            entrenamiento.setActualizadoEn(ahora());
            guardar();
        }
        return EntrenamientoResponse.de(entrenamiento);
    }

    // Definitivo, con sus bloques.
    public void borrar(int usuarioId, int id) {
        if (entrenamientos.borrar(id, usuarioId) == 0) {
            throw entrenamientoNoEncontrado();
        }
    }

    // Un bloque pedido ya resuelto: el que existía o el ejercicio de la biblioteca.
    private record Pedido(BloqueRequest request, Bloque existente, Ejercicio ejercicio) {
    }

    // Controla cada bloque pedido sin modificar nada todavía.
    private List<Pedido> resolver(int usuarioId, Entrenamiento entrenamiento, List<BloqueRequest> pedidos) {
        Set<Integer> repetidos = new HashSet<>();
        List<Pedido> resueltos = new ArrayList<>();
        for (BloqueRequest request : pedidos) {
            if (request.id() != null) {
                Bloque existente = buscarBloque(entrenamiento, request.id());
                if (!repetidos.add(request.id())) {
                    throw new DatosInvalidosException("Un bloque aparece más de una vez.");
                }
                if (existente.getTipo() == TipoBloque.LIBRE) {
                    controlarTitulo(request);
                }
                resueltos.add(new Pedido(request, existente, null));
            } else if (request.ejercicioId() != null) {
                Ejercicio ejercicio = ejercicios.findByIdAndUsuarioId(request.ejercicioId(), usuarioId)
                        .orElseThrow(() -> new RecursoNoEncontradoException("Ejercicio no encontrado"));
                resueltos.add(new Pedido(request, null, ejercicio));
            } else {
                controlarTitulo(request);
                resueltos.add(new Pedido(request, null, null));
            }
        }
        return resueltos;
    }

    private static void controlarTitulo(BloqueRequest request) {
        if (request.titulo() == null) {
            throw new DatosInvalidosException("Un bloque libre necesita un título.");
        }
    }

    // El bloque que queda en la lista: el existente con sus cambios, o uno nuevo.
    private Bloque aplicar(Entrenamiento entrenamiento, Pedido pedido) {
        BloqueRequest request = pedido.request();
        if (pedido.existente() != null) {
            Bloque bloque = pedido.existente();
            bloque.setDuracionMinutos(request.duracionMinutos());
            bloque.setNotas(request.notas());
            if (bloque.getTipo() == TipoBloque.LIBRE) {
                bloque.setTitulo(request.titulo());
            }
            return bloque;
        }
        Ejercicio ejercicio = pedido.ejercicio();
        if (ejercicio == null) {
            return Bloque.libre(entrenamiento, request.titulo(), request.duracionMinutos(), request.notas());
        }
        Integer duracion = request.duracionMinutos() != null ? request.duracionMinutos() : ejercicio.getDuracionMinutos();
        return Bloque.deEjercicio(
                entrenamiento, ejercicio.getId(), ejercicio.getNombre(), copiaDe(ejercicio), duracion, request.notas());
    }

    private String copiaDe(Ejercicio ejercicio) {
        return jsonMapper.writeValueAsString(EjercicioCopia.de(ejercicio));
    }

    private void controlarVersion(Entrenamiento entrenamiento, int version) {
        if (entrenamiento.getVersion() != version) {
            throw new ConflictoException(VERSION_VIEJA);
        }
    }

    // Hace el UPDATE ya, para responder con la versión nueva. Si otro pedido
    // guardó entre la lectura y acá, @Version lo frena. Es flush y no save: la
    // entidad ya está cargada, y un merge con cascada podría duplicar los
    // bloques nuevos.
    private void guardar() {
        try {
            entrenamientos.flush();
        } catch (ObjectOptimisticLockingFailureException e) {
            throw new ConflictoException(VERSION_VIEJA);
        }
    }

    private Entrenamiento buscar(int usuarioId, int id) {
        return entrenamientos.findByIdAndEquipoUsuarioId(id, usuarioId)
                .orElseThrow(EntrenamientoService::entrenamientoNoEncontrado);
    }

    private Equipo buscarEquipo(int usuarioId, int equipoId) {
        return equipos.findByIdAndUsuarioId(equipoId, usuarioId)
                .orElseThrow(() -> new RecursoNoEncontradoException("Equipo no encontrado"));
    }

    private static Bloque buscarBloque(Entrenamiento entrenamiento, int bloqueId) {
        return entrenamiento.getBloques().stream()
                .filter(b -> b.getId() == bloqueId)
                .findFirst()
                .orElseThrow(() -> new RecursoNoEncontradoException("Bloque no encontrado"));
    }

    private static RecursoNoEncontradoException entrenamientoNoEncontrado() {
        return new RecursoNoEncontradoException("Entrenamiento no encontrado");
    }

    // En microsegundos, como los guarda PostgreSQL: la respuesta muestra lo
    // mismo que después devuelve el GET.
    private static Instant ahora() {
        return Instant.now().truncatedTo(ChronoUnit.MICROS);
    }
}
