package com.voleycoach.model;

import java.util.HashMap;
import java.util.Map;

import org.hibernate.annotations.ColumnTransformer;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.MapKeyColumn;

// Un bloque de un entrenamiento: una copia de un ejercicio de la biblioteca o
// uno libre. La copia no cambia si el ejercicio se edita o se borra
// (decisiones 35 y 40). Solo guarda el dato: las reglas van en service/.
@Entity
public class Bloque {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int id;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    private Entrenamiento entrenamiento;

    private int orden;

    @Enumerated(EnumType.STRING)
    private TipoBloque tipo;

    private String titulo;

    private Integer duracionMinutos;

    private String notas;

    // El JSON de la copia tal cual, en una columna jsonb. Null en un bloque libre.
    @Column(columnDefinition = "jsonb")
    @ColumnTransformer(write = "?::jsonb")
    private String ejercicioCopia;

    // Id simple, no una relación: la base lo pone en null cuando se borra el
    // ejercicio de origen. updatable = false para que un guardado simultáneo
    // no vuelva a escribir un id que ya se borró.
    @Column(updatable = false)
    private Integer ejercicioId;

    // La jugadora real de cada jugadora del dibujo de la copia: id del
    // elemento -> jugadora (decisión 41). Vacío en un bloque libre.
    @ManyToMany
    @JoinTable(name = "asignacion",
            joinColumns = @JoinColumn(name = "bloque_id"),
            inverseJoinColumns = @JoinColumn(name = "jugadora_id"))
    @MapKeyColumn(name = "elemento_id")
    private Map<String, Jugadora> asignaciones = new HashMap<>();

    public Bloque() {
    }

    // Bloque libre.
    public static Bloque libre(Entrenamiento entrenamiento, String titulo, Integer duracionMinutos, String notas) {
        Bloque bloque = new Bloque();
        bloque.entrenamiento = entrenamiento;
        bloque.tipo = TipoBloque.LIBRE;
        bloque.titulo = titulo;
        bloque.duracionMinutos = duracionMinutos;
        bloque.notas = notas;
        return bloque;
    }

    // Bloque con la copia de un ejercicio de la biblioteca.
    public static Bloque deEjercicio(
            Entrenamiento entrenamiento, int ejercicioId, String titulo, String copia,
            Integer duracionMinutos, String notas) {
        Bloque bloque = new Bloque();
        bloque.entrenamiento = entrenamiento;
        bloque.tipo = TipoBloque.EJERCICIO;
        bloque.ejercicioId = ejercicioId;
        bloque.titulo = titulo;
        bloque.ejercicioCopia = copia;
        bloque.duracionMinutos = duracionMinutos;
        bloque.notas = notas;
        return bloque;
    }

    // Copia de este bloque para otro entrenamiento (duplicar).
    public Bloque copiaPara(Entrenamiento destino) {
        Bloque copia = new Bloque();
        copia.entrenamiento = destino;
        copia.tipo = tipo;
        copia.titulo = titulo;
        copia.duracionMinutos = duracionMinutos;
        copia.notas = notas;
        copia.ejercicioCopia = ejercicioCopia;
        copia.ejercicioId = ejercicioId;
        return copia;
    }

    public int getId() {
        return id;
    }

    public Entrenamiento getEntrenamiento() {
        return entrenamiento;
    }

    public int getOrden() {
        return orden;
    }

    public TipoBloque getTipo() {
        return tipo;
    }

    public String getTitulo() {
        return titulo;
    }

    public Integer getDuracionMinutos() {
        return duracionMinutos;
    }

    public String getNotas() {
        return notas;
    }

    public String getEjercicioCopia() {
        return ejercicioCopia;
    }

    public Integer getEjercicioId() {
        return ejercicioId;
    }

    public Map<String, Jugadora> getAsignaciones() {
        return asignaciones;
    }

    public void setOrden(int orden) {
        this.orden = orden;
    }

    // Solo en un bloque libre: uno con ejercicio toma el título de la copia.
    public void setTitulo(String titulo) {
        this.titulo = titulo;
    }

    public void setDuracionMinutos(Integer duracionMinutos) {
        this.duracionMinutos = duracionMinutos;
    }

    public void setNotas(String notas) {
        this.notas = notas;
    }

    // El título y la copia de un bloque con ejercicio cambian juntos.
    public void setEjercicio(String titulo, String copia) {
        this.titulo = titulo;
        this.ejercicioCopia = copia;
    }

    // MISMO mapa (nunca lo reemplaza) para que Hibernate guarde solo la
    // diferencia.
    public void setAsignaciones(Map<String, Jugadora> nuevas) {
        Map<String, Jugadora> copia = new HashMap<>(nuevas);
        asignaciones.clear();
        asignaciones.putAll(copia);
    }
}
