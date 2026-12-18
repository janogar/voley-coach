package com.voleycoach.model;

import java.time.Instant;

import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;

// Equipo de un usuario. Se crea sin archivar.
@Entity
public class Equipo {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int id;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    private Usuario usuario;

    private String nombre;

    private String categoria;

    private String temporada;

    private boolean archivado;

    private Instant creadoEn;

    public Equipo() {
    }

    public Equipo(Usuario usuario, Instant creadoEn) {
        this.usuario = usuario;
        this.creadoEn = creadoEn;
    }

    public int getId() {
        return id;
    }

    public Usuario getUsuario() {
        return usuario;
    }

    public String getNombre() {
        return nombre;
    }

    public String getCategoria() {
        return categoria;
    }

    public String getTemporada() {
        return temporada;
    }

    public boolean isArchivado() {
        return archivado;
    }

    public Instant getCreadoEn() {
        return creadoEn;
    }

    public void setNombre(String nombre) {
        this.nombre = nombre;
    }

    public void setCategoria(String categoria) {
        this.categoria = categoria;
    }

    public void setTemporada(String temporada) {
        this.temporada = temporada;
    }

    public void setArchivado(boolean archivado) {
        this.archivado = archivado;
    }
}
