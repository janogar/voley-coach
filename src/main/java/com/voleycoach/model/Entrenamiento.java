package com.voleycoach.model;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Version;

// Entrenamiento de un equipo, con sus bloques en orden. Solo guarda el dato:
// las reglas van en service/. El equipo no se cambia después de crear.
@Entity
public class Entrenamiento {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int id;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    private Equipo equipo;

    private LocalDate fecha;

    private LocalTime hora;

    private String objetivo;

    @Enumerated(EnumType.STRING)
    private EstadoEntrenamiento estado;

    // Hibernate la sube con cada cambio y frena un UPDATE con una versión vieja.
    @Version
    private int version;

    private Instant creadoEn;

    private Instant actualizadoEn;

    @OneToMany(mappedBy = "entrenamiento", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("orden")
    private List<Bloque> bloques = new ArrayList<>();

    public Entrenamiento() {
    }

    public Entrenamiento(Equipo equipo, LocalDate fecha, Instant creadoEn) {
        this.equipo = equipo;
        this.fecha = fecha;
        this.estado = EstadoEntrenamiento.PLANIFICADO;
        this.creadoEn = creadoEn;
        this.actualizadoEn = creadoEn;
    }

    public int getId() {
        return id;
    }

    public Equipo getEquipo() {
        return equipo;
    }

    public LocalDate getFecha() {
        return fecha;
    }

    public LocalTime getHora() {
        return hora;
    }

    public String getObjetivo() {
        return objetivo;
    }

    public EstadoEntrenamiento getEstado() {
        return estado;
    }

    public int getVersion() {
        return version;
    }

    public Instant getCreadoEn() {
        return creadoEn;
    }

    public Instant getActualizadoEn() {
        return actualizadoEn;
    }

    public List<Bloque> getBloques() {
        return bloques;
    }

    public void setFecha(LocalDate fecha) {
        this.fecha = fecha;
    }

    public void setHora(LocalTime hora) {
        this.hora = hora;
    }

    public void setObjetivo(String objetivo) {
        this.objetivo = objetivo;
    }

    public void setEstado(EstadoEntrenamiento estado) {
        this.estado = estado;
    }

    public void setActualizadoEn(Instant actualizadoEn) {
        this.actualizadoEn = actualizadoEn;
    }

    // Deja exactamente estos bloques, en este orden, y los numera. Cambia la
    // MISMA colección (nunca la reemplaza) para que Hibernate borre los que
    // ya no están (orphanRemoval).
    public void setBloques(List<Bloque> nuevos) {
        List<Bloque> lista = new ArrayList<>(nuevos);
        bloques.clear();
        bloques.addAll(lista);
        for (int i = 0; i < lista.size(); i++) {
            lista.get(i).setOrden(i);
        }
    }
}
