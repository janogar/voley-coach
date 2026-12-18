package com.voleycoach.model;

import java.time.Instant;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;

// Jugadora del plantel de un equipo. Se crea activa; el número y el puesto
// pueden faltar (null).
@Entity
public class Jugadora {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int id;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    private Equipo equipo;

    private String nombre;

    private Integer numero;

    @Enumerated(EnumType.STRING)
    private Puesto puesto;

    private boolean activa = true;

    private Instant creadoEn;

    public Jugadora() {
    }

    public Jugadora(Equipo equipo, Instant creadoEn) {
        this.equipo = equipo;
        this.creadoEn = creadoEn;
    }

    public int getId() {
        return id;
    }

    public Equipo getEquipo() {
        return equipo;
    }

    public String getNombre() {
        return nombre;
    }

    public Integer getNumero() {
        return numero;
    }

    public Puesto getPuesto() {
        return puesto;
    }

    public boolean isActiva() {
        return activa;
    }

    public Instant getCreadoEn() {
        return creadoEn;
    }

    public void setNombre(String nombre) {
        this.nombre = nombre;
    }

    public void setNumero(Integer numero) {
        this.numero = numero;
    }

    public void setPuesto(Puesto puesto) {
        this.puesto = puesto;
    }

    public void setActiva(boolean activa) {
        this.activa = activa;
    }
}
