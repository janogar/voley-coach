package com.voleycoach.service;

import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.voleycoach.dto.AsignacionRequest;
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
import com.voleycoach.model.Jugadora;
import com.voleycoach.model.TipoBloque;
import com.voleycoach.repository.EjercicioRepository;
import com.voleycoach.repository.EntrenamientoRepository;
import com.voleycoach.repository.EquipoRepository;
import com.voleycoach.repository.JugadoraRepository;
import com.voleycoach.service.excepcion.ConflictoException;
import com.voleycoach.service.excepcion.DatosInvalidosException;
import com.voleycoach.service.excepcion.RecursoNoEncontradoException;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

// Entrenamientos de los equipos del usuario y sus bloques. Cada usuario ve y
// cambia solo los suyos: uno de otro usuario da 404, igual que uno que no
// existe. Un bloque guarda su propia copia del ejercicio (decisión 40).
@Service
@Transactional
public class EntrenamientoService {

    private static final String VERSION_VIEJA =
            "Este entrenamiento se guardó desde otro lado. Recargalo para ver los últimos cambios.";

    private static final String PLAN_BLOQUEADO =
            "Este entrenamiento ya está realizado y el plan no se puede cambiar. Volvelo a planificado primero.";

    private final EntrenamientoRepository entrenamientos;
    private final EquipoRepository equipos;
    private final EjercicioRepository ejercicios;
    private final JugadoraRepository jugadoras;
    private final JsonMapper jsonMapper;

    public EntrenamientoService(
            EntrenamientoRepository entrenamientos,
            EquipoRepository equipos,
            EjercicioRepository ejercicios,
            JugadoraRepository jugadoras,
            JsonMapper jsonMapper) {
        this.entrenamientos = entrenamientos;
        this.equipos = equipos;
        this.ejercicios = ejercicios;
        this.jugadoras = jugadoras;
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
        controlarNoRealizado(entrenamiento);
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
        controlarNoRealizado(entrenamiento);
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
        // Solo siguen las asignaciones de elementos que todavía son jugadoras.
        Set<String> jugadorasDelDibujo = idsDeJugadoras(ejercicio.getDibujo());
        Map<String, Jugadora> vigentes = new HashMap<>(bloque.getAsignaciones());
        vigentes.keySet().retainAll(jugadorasDelDibujo);
        bloque.setAsignaciones(vigentes);
        entrenamiento.setActualizadoEn(ahora());
        guardar();
        return EntrenamientoResponse.de(entrenamiento);
    }

    // Al equipo y la fecha elegidos, con la misma hora y objetivo y una copia
    // de los bloques (decisión 42). Siempre queda PLANIFICADO. Las jugadoras
    // asignadas se copian solo al mismo equipo: en otro se quitan los nombres.
    public EntrenamientoResponse duplicar(int usuarioId, int id, EntrenamientoDuplicarRequest request) {
        Entrenamiento original = buscar(usuarioId, id);
        Equipo equipo = buscarEquipo(usuarioId, request.equipoId());
        Entrenamiento copia = new Entrenamiento(equipo, request.fecha(), ahora());
        copia.setHora(original.getHora());
        copia.setObjetivo(original.getObjetivo());
        boolean mismoEquipo = equipo.getId() == original.getEquipo().getId();
        List<Bloque> bloques = new ArrayList<>();
        for (Bloque bloque : original.getBloques()) {
            Bloque copiado = bloque.copiaPara(copia);
            if (mismoEquipo) {
                copiado.setAsignaciones(bloque.getAsignaciones());
            }
            bloques.add(copiado);
        }
        copia.setBloques(bloques);
        return EntrenamientoResponse.de(entrenamientos.saveAndFlush(copia));
    }

    // Cancelar y reactivar. Repetirlo no cambia nada, ni la versión.
    public EntrenamientoResponse cambiarEstado(int usuarioId, int id, EstadoEntrenamiento estado) {
        Entrenamiento entrenamiento = buscar(usuarioId, id);
        controlarNoRealizado(entrenamiento);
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
    // asignaciones es null si el pedido no las trae (se conservan las que tenía).
    private record Pedido(BloqueRequest request, Bloque existente, Ejercicio ejercicio,
            Map<String, Jugadora> asignaciones) {
    }

    // Controla cada bloque pedido sin modificar nada todavía.
    private List<Pedido> resolver(int usuarioId, Entrenamiento entrenamiento, List<BloqueRequest> pedidos) {
        Set<Integer> repetidos = new HashSet<>();
        List<Pedido> resueltos = new ArrayList<>();
        // El plantel se pide una sola vez, y solo si algún bloque trae asignaciones.
        Map<Integer, Jugadora> plantel = null;
        for (BloqueRequest request : pedidos) {
            if (plantel == null && request.asignaciones() != null && !request.asignaciones().isEmpty()) {
                plantel = new HashMap<>();
                for (Jugadora jugadora : jugadoras.listarPlantel(entrenamiento.getEquipo().getId(), usuarioId)) {
                    plantel.put(jugadora.getId(), jugadora);
                }
            }
            if (request.id() != null) {
                Bloque existente = buscarBloque(entrenamiento, request.id());
                if (!repetidos.add(request.id())) {
                    throw new DatosInvalidosException("Un bloque aparece más de una vez.");
                }
                if (existente.getTipo() == TipoBloque.LIBRE) {
                    controlarTitulo(request);
                }
                resueltos.add(new Pedido(request, existente, null,
                        resolverAsignaciones(request, existente.getTipo() == TipoBloque.LIBRE ? null
                                : dibujoDe(existente.getEjercicioCopia()), existente, plantel)));
            } else if (request.ejercicioId() != null) {
                Ejercicio ejercicio = ejercicios.findByIdAndUsuarioId(request.ejercicioId(), usuarioId)
                        .orElseThrow(() -> new RecursoNoEncontradoException("Ejercicio no encontrado"));
                resueltos.add(new Pedido(request, null, ejercicio,
                        resolverAsignaciones(request, ejercicio.getDibujo(), null, plantel)));
            } else {
                controlarTitulo(request);
                resueltos.add(new Pedido(request, null, null,
                        resolverAsignaciones(request, null, null, plantel)));
            }
        }
        return resueltos;
    }

    // Las asignaciones pedidas de un bloque, ya controladas. dibujo es el de la
    // copia del bloque (null en un bloque libre); existente, el bloque que ya
    // estaba guardado (null si es nuevo). Devuelve null si el pedido no las trae.
    private Map<String, Jugadora> resolverAsignaciones(
            BloqueRequest request, String dibujo, Bloque existente, Map<Integer, Jugadora> plantel) {
        List<AsignacionRequest> pedidas = request.asignaciones();
        if (pedidas == null) {
            return null;
        }
        if (pedidas.isEmpty()) {
            return new HashMap<>();
        }
        if (dibujo == null) {
            throw new DatosInvalidosException("Un bloque libre no tiene jugadoras del dibujo para asignar.");
        }
        Set<String> delDibujo = idsDeJugadoras(dibujo);
        Map<String, Jugadora> guardadas = existente == null ? Map.of() : existente.getAsignaciones();
        Map<String, Jugadora> resueltas = new HashMap<>();
        Set<Integer> usadas = new HashSet<>();
        for (AsignacionRequest pedida : pedidas) {
            String elemento = pedida.elementoId();
            if (!delDibujo.contains(elemento)) {
                throw new DatosInvalidosException(
                        "El elemento " + elemento + " no es una jugadora del dibujo de este bloque.");
            }
            if (resueltas.containsKey(elemento)) {
                throw new DatosInvalidosException("El elemento " + elemento + " aparece más de una vez.");
            }
            Jugadora jugadora = plantel.get(pedida.jugadoraId());
            if (jugadora == null) {
                throw new RecursoNoEncontradoException("Una jugadora asignada no está en el plantel de este equipo.");
            }
            if (!usadas.add(jugadora.getId())) {
                throw new DatosInvalidosException(jugadora.getNombre() + " está asignada más de una vez en el bloque.");
            }
            Jugadora anterior = guardadas.get(elemento);
            boolean yaEstabaAsi = anterior != null && anterior.getId() == jugadora.getId();
            if (!jugadora.isActiva() && !yaEstabaAsi) {
                throw new DatosInvalidosException(jugadora.getNombre() + " está dada de baja y no se puede asignar.");
            }
            resueltas.put(elemento, jugadora);
        }
        return resueltas;
    }

    // El dibujo de la copia guardada de un bloque (JSON), o null si no tiene.
    private String dibujoDe(String copia) {
        JsonNode dibujo = copia == null ? null : jsonMapper.readTree(copia).get("dibujo");
        return dibujo == null ? null : jsonMapper.writeValueAsString(dibujo);
    }

    // Ids de los elementos que son jugadoras del dibujo (sin el coach). Una
    // forma inesperada no rompe: lo que no se entiende no cuenta.
    private Set<String> idsDeJugadoras(String dibujo) {
        Set<String> ids = new HashSet<>();
        if (dibujo == null) {
            return ids;
        }
        JsonNode elementos = jsonMapper.readTree(dibujo).get("elementos");
        if (elementos == null || !elementos.isArray()) {
            return ids;
        }
        for (JsonNode elemento : elementos) {
            JsonNode id = elemento.get("id");
            JsonNode tipo = elemento.get("tipo");
            JsonNode puesto = elemento.get("puesto");
            boolean esCoach = puesto != null && puesto.isString() && puesto.asString().equals("coach");
            if (id != null && id.isString() && tipo != null && tipo.isString()
                    && tipo.asString().equals("jugadora") && !esCoach) {
                ids.add(id.asString());
            }
        }
        return ids;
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
            asignar(bloque, pedido);
            return bloque;
        }
        Ejercicio ejercicio = pedido.ejercicio();
        Bloque bloque;
        if (ejercicio == null) {
            bloque = Bloque.libre(entrenamiento, request.titulo(), request.duracionMinutos(), request.notas());
        } else {
            Integer duracion = request.duracionMinutos() != null ? request.duracionMinutos() : ejercicio.getDuracionMinutos();
            bloque = Bloque.deEjercicio(
                    entrenamiento, ejercicio.getId(), ejercicio.getNombre(), copiaDe(ejercicio), duracion, request.notas());
        }
        asignar(bloque, pedido);
        return bloque;
    }

    // Sin asignaciones en el pedido, el bloque conserva las que tenía.
    private static void asignar(Bloque bloque, Pedido pedido) {
        if (pedido.asignaciones() != null) {
            bloque.setAsignaciones(pedido.asignaciones());
        }
    }

    private String copiaDe(Ejercicio ejercicio) {
        return jsonMapper.writeValueAsString(EjercicioCopia.de(ejercicio));
    }

    private static void controlarNoRealizado(Entrenamiento entrenamiento) {
        if (entrenamiento.getEstado() == EstadoEntrenamiento.REALIZADO) {
            throw new ConflictoException(PLAN_BLOQUEADO);
        }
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
