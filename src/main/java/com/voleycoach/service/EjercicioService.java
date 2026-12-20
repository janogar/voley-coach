package com.voleycoach.service;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.voleycoach.dto.EjercicioRequest;
import com.voleycoach.dto.EjercicioResponse;
import com.voleycoach.dto.EjercicioResumenResponse;
import com.voleycoach.model.Ejercicio;
import com.voleycoach.repository.EjercicioRepository;
import com.voleycoach.repository.UsuarioRepository;
import com.voleycoach.service.ControlDibujo.DibujoControlado;
import com.voleycoach.service.excepcion.ConflictoException;
import com.voleycoach.service.excepcion.DatosInvalidosException;
import com.voleycoach.service.excepcion.RecursoNoEncontradoException;

// Biblioteca de ejercicios. Cada usuario ve y cambia solo los suyos: uno de
// otro usuario da 404, igual que uno que no existe.
@Service
@Transactional
public class EjercicioService {

    static final int NOMBRE_MAXIMO = 100;

    private static final String SUFIJO_COPIA = " (copia)";

    private static final String VERSION_VIEJA =
            "Este ejercicio se guardó desde otro lado. Recargalo para ver los últimos cambios.";

    private final EjercicioRepository ejercicios;
    private final UsuarioRepository usuarios;
    private final ControlDibujo controlDibujo;

    public EjercicioService(
            EjercicioRepository ejercicios,
            UsuarioRepository usuarios,
            ControlDibujo controlDibujo) {
        this.ejercicios = ejercicios;
        this.usuarios = usuarios;
        this.controlDibujo = controlDibujo;
    }

    @Transactional(readOnly = true)
    public List<EjercicioResumenResponse> listar(int usuarioId) {
        return ejercicios.listarResumenes(usuarioId);
    }

    @Transactional(readOnly = true)
    public EjercicioResponse ver(int usuarioId, int id) {
        return EjercicioResponse.de(buscar(usuarioId, id));
    }

    // Sin dibujo, guarda uno vacío: versión 1, sin elementos y un paso.
    public EjercicioResponse crear(int usuarioId, EjercicioRequest request) {
        DibujoControlado dibujo = request.dibujo() == null
                ? ControlDibujo.VACIO
                : controlDibujo.controlar(request.dibujo());
        Ejercicio ejercicio = new Ejercicio(usuarios.getReferenceById(usuarioId), ahora());
        copiarDatos(request, ejercicio);
        ejercicio.setDibujo(dibujo.json(), dibujo.miniatura(), dibujo.cantidadJugadoras(), dibujo.materiales());
        return EjercicioResponse.de(ejercicios.saveAndFlush(ejercicio));
    }

    // Con una versión distinta de la guardada, 409 (decisión 34). Sin dibujo,
    // conserva el que había: así la biblioteca puede cambiar solo los datos.
    public EjercicioResponse modificar(int usuarioId, int id, EjercicioRequest request) {
        if (request.version() == null) {
            throw new DatosInvalidosException("Falta el número de versión del ejercicio.");
        }
        DibujoControlado dibujo = request.dibujo() == null ? null : controlDibujo.controlar(request.dibujo());
        Ejercicio ejercicio = buscar(usuarioId, id);
        if (ejercicio.getVersion() != request.version()) {
            throw new ConflictoException(VERSION_VIEJA);
        }
        copiarDatos(request, ejercicio);
        if (dibujo != null) {
            ejercicio.setDibujo(dibujo.json(), dibujo.miniatura(), dibujo.cantidadJugadoras(), dibujo.materiales());
        }
        ejercicio.setActualizadoEn(ahora());
        try {
            // Hace el UPDATE ya, para responder con la versión nueva. Si otro
            // pedido guardó entre la lectura y acá, @Version lo frena.
            ejercicios.saveAndFlush(ejercicio);
        } catch (ObjectOptimisticLockingFailureException e) {
            throw new ConflictoException(VERSION_VIEJA);
        }
        return EjercicioResponse.de(ejercicio);
    }

    public EjercicioResponse duplicar(int usuarioId, int id) {
        Ejercicio original = buscar(usuarioId, id);
        Ejercicio copia = new Ejercicio(original.getUsuario(), ahora());
        copia.setNombre(nombreDeCopia(original.getNombre()));
        copia.setObjetivo(original.getObjetivo());
        copia.setDescripcion(original.getDescripcion());
        copia.setNivel(original.getNivel());
        copia.setDuracionMinutos(original.getDuracionMinutos());
        copia.setEtiquetas(List.copyOf(original.getEtiquetas()));
        copia.setDibujo(original.getDibujo(), original.getMiniatura(), original.getCantidadJugadoras(),
                List.copyOf(original.getMateriales()));
        return EjercicioResponse.de(ejercicios.saveAndFlush(copia));
    }

    // Definitivo (decisión 35).
    public void borrar(int usuarioId, int id) {
        ejercicios.delete(buscar(usuarioId, id));
    }

    // "<nombre> (copia)". Si pasa de 100 caracteres se recorta el nombre, no
    // el sufijo, sin partir un carácter de dos mitades (un emoji).
    static String nombreDeCopia(String nombre) {
        int lugar = NOMBRE_MAXIMO - SUFIJO_COPIA.length();
        if (nombre.length() > lugar) {
            if (Character.isHighSurrogate(nombre.charAt(lugar - 1))) {
                lugar--;
            }
            nombre = nombre.substring(0, lugar).stripTrailing();
        }
        return nombre + SUFIJO_COPIA;
    }

    private Ejercicio buscar(int usuarioId, int id) {
        return ejercicios.findByIdAndUsuarioId(id, usuarioId)
                .orElseThrow(() -> new RecursoNoEncontradoException("Ejercicio no encontrado"));
    }

    private static void copiarDatos(EjercicioRequest request, Ejercicio ejercicio) {
        ejercicio.setNombre(request.nombre());
        ejercicio.setObjetivo(request.objetivo());
        ejercicio.setDescripcion(request.descripcion());
        ejercicio.setNivel(request.nivel());
        ejercicio.setDuracionMinutos(request.duracionMinutos());
        ejercicio.setEtiquetas(request.etiquetas());
    }

    // En microsegundos, como los guarda PostgreSQL: la respuesta muestra lo
    // mismo que después devuelve el GET.
    private Instant ahora() {
        return Instant.now().truncatedTo(ChronoUnit.MICROS);
    }
}
