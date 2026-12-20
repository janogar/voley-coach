package com.voleycoach.model;

import java.time.Instant;
import java.util.List;

import org.hibernate.annotations.ColumnTransformer;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Version;

// Ejercicio de la biblioteca de un usuario. Solo guarda el dato: las reglas
// (control del dibujo, cálculo de jugadoras y materiales) van en service/.
@Entity
public class Ejercicio {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int id;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    private Usuario usuario;

    private String nombre;

    @Enumerated(EnumType.STRING)
    private Objetivo objetivo;

    private String descripcion;

    @Enumerated(EnumType.STRING)
    private Nivel nivel;

    private Integer duracionMinutos;

    @JdbcTypeCode(SqlTypes.ARRAY)
    private List<String> etiquetas;

    // El JSON tal cual, en una columna jsonb.
    @Column(columnDefinition = "jsonb")
    @ColumnTransformer(write = "?::jsonb")
    private String dibujo;

    // Versión reducida del dibujo para las listas (decisión 68).
    @Column(columnDefinition = "jsonb")
    @ColumnTransformer(write = "?::jsonb")
    private String miniatura;

    private int cantidadJugadoras;

    @JdbcTypeCode(SqlTypes.ARRAY)
    private List<String> materiales;

    // Hibernate la sube con cada cambio y frena un UPDATE con una versión vieja.
    @Version
    private int version;

    private Instant creadoEn;

    private Instant actualizadoEn;

    public Ejercicio() {
    }

    public Ejercicio(Usuario usuario, Instant creadoEn) {
        this.usuario = usuario;
        this.creadoEn = creadoEn;
        this.actualizadoEn = creadoEn;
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

    public Objetivo getObjetivo() {
        return objetivo;
    }

    public String getDescripcion() {
        return descripcion;
    }

    public Nivel getNivel() {
        return nivel;
    }

    public Integer getDuracionMinutos() {
        return duracionMinutos;
    }

    public List<String> getEtiquetas() {
        return etiquetas;
    }

    public String getDibujo() {
        return dibujo;
    }

    public String getMiniatura() {
        return miniatura;
    }

    public int getCantidadJugadoras() {
        return cantidadJugadoras;
    }

    public List<String> getMateriales() {
        return materiales;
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

    public void setNombre(String nombre) {
        this.nombre = nombre;
    }

    public void setObjetivo(Objetivo objetivo) {
        this.objetivo = objetivo;
    }

    public void setDescripcion(String descripcion) {
        this.descripcion = descripcion;
    }

    public void setNivel(Nivel nivel) {
        this.nivel = nivel;
    }

    public void setDuracionMinutos(Integer duracionMinutos) {
        this.duracionMinutos = duracionMinutos;
    }

    public void setEtiquetas(List<String> etiquetas) {
        this.etiquetas = etiquetas;
    }

    // El dibujo y lo que se calcula de él cambian juntos.
    public void setDibujo(String dibujo, String miniatura, int cantidadJugadoras, List<String> materiales) {
        this.dibujo = dibujo;
        this.miniatura = miniatura;
        this.cantidadJugadoras = cantidadJugadoras;
        this.materiales = materiales;
    }

    public void setActualizadoEn(Instant actualizadoEn) {
        this.actualizadoEn = actualizadoEn;
    }
}
