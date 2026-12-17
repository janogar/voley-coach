package com.voleycoach.model;

import java.time.Instant;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;

// Refresh token guardado en la base (decisión 19). Solo se guarda el hash del
// valor. reemplazadoEn: se rotó y vale 60 segundos más; revocadoEn: la sesión
// se cerró y no vale nunca más.
@Entity
public class RefreshToken {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int id;

    @ManyToOne(optional = false)
    private Usuario usuario;

    private String tokenHash;

    private Instant creadoEn;

    private Instant venceEn;

    private Instant reemplazadoEn;

    private Instant revocadoEn;

    public RefreshToken() {
    }

    public RefreshToken(
            Usuario usuario,
            String tokenHash,
            Instant creadoEn,
            Instant venceEn) {

        this.usuario = usuario;
        this.tokenHash = tokenHash;
        this.creadoEn = creadoEn;
        this.venceEn = venceEn;
    }

    public int getId() {
        return id;
    }

    public Usuario getUsuario() {
        return usuario;
    }

    public String getTokenHash() {
        return tokenHash;
    }

    public Instant getCreadoEn() {
        return creadoEn;
    }

    public Instant getVenceEn() {
        return venceEn;
    }

    public Instant getReemplazadoEn() {
        return reemplazadoEn;
    }

    public void setReemplazadoEn(Instant reemplazadoEn) {
        this.reemplazadoEn = reemplazadoEn;
    }

    public Instant getRevocadoEn() {
        return revocadoEn;
    }

    public void setRevocadoEn(Instant revocadoEn) {
        this.revocadoEn = revocadoEn;
    }
}
