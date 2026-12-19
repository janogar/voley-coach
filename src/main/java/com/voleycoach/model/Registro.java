package com.voleycoach.model;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.MapKeyColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Version;

// Registro de un entrenamiento: nota general, qué se hizo en cada bloque y
// asistencia/nota por jugadora (decisiones 11 y 53). Tiene versión propia para
// no chocar con el armado del plan. Solo guarda el dato: las reglas van en service/.
@Entity
public class Registro {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int id;

    @OneToOne(optional = false, fetch = FetchType.LAZY)
    private Entrenamiento entrenamiento;

    private String notaGeneral;

    // Hibernate la sube con cada UPDATE del registro y frena uno con versión vieja.
    @Version
    private int version;

    private Instant creadoEn;

    private Instant actualizadoEn;

    @ElementCollection
    @CollectionTable(name = "registro_bloque", joinColumns = @JoinColumn(name = "registro_id"))
    @MapKeyColumn(name = "bloque_id")
    private Map<Integer, RegistroBloque> bloques = new HashMap<>();

    @ElementCollection
    @CollectionTable(name = "registro_jugadora", joinColumns = @JoinColumn(name = "registro_id"))
    @MapKeyColumn(name = "jugadora_id")
    private Map<Integer, RegistroJugadora> jugadoras = new HashMap<>();

    public Registro() {
    }

    public Registro(Entrenamiento entrenamiento, Instant creadoEn) {
        this.entrenamiento = entrenamiento;
        this.creadoEn = creadoEn;
        this.actualizadoEn = creadoEn;
    }

    public int getId() {
        return id;
    }

    public Entrenamiento getEntrenamiento() {
        return entrenamiento;
    }

    public String getNotaGeneral() {
        return notaGeneral;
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

    public Map<Integer, RegistroBloque> getBloques() {
        return bloques;
    }

    public Map<Integer, RegistroJugadora> getJugadoras() {
        return jugadoras;
    }

    public void setNotaGeneral(String notaGeneral) {
        this.notaGeneral = notaGeneral;
    }

    public void setActualizadoEn(Instant actualizadoEn) {
        this.actualizadoEn = actualizadoEn;
    }

    // MISMO mapa (nunca lo reemplaza) para que Hibernate guarde solo la diferencia.
    public void setBloques(Map<Integer, RegistroBloque> nuevos) {
        Map<Integer, RegistroBloque> copia = new HashMap<>(nuevos);
        bloques.clear();
        bloques.putAll(copia);
    }

    // MISMO mapa (nunca lo reemplaza) para que Hibernate guarde solo la diferencia.
    public void setJugadoras(Map<Integer, RegistroJugadora> nuevas) {
        Map<Integer, RegistroJugadora> copia = new HashMap<>(nuevas);
        jugadoras.clear();
        jugadoras.putAll(copia);
    }
}
