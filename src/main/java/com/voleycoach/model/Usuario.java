package com.voleycoach.model;

import java.time.Instant;
import java.util.Locale;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;

// Solo guarda el dato: las reglas van en service/. Los usuarios los crea el
// administrador (decisión 18).
@Entity
public class Usuario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int id;

    private String nombre;

    private String apellido;

    @Column(nullable = false)
    private String email;

    private String passwordHash;

    @Enumerated(EnumType.STRING)
    private Rol rol;

    private boolean activo;

    private boolean debeCambiarPassword;

    private int intentosFallidos;

    private Instant bloqueadoHasta;

    private boolean bloqueoManual;

    public Usuario() {
    }

    public Usuario(
            String nombre,
            String email,
            String passwordHash,
            Rol rol,
            boolean activo) {

        this.nombre = nombre;
        this.email = normalizarEmail(email);
        this.passwordHash = passwordHash;
        this.rol = rol;
        this.activo = activo;
    }

    // Única regla para el email: sin espacios en los bordes y en minúsculas.
    // La usan el alta, el login y PrimerAdmin; el teclado del celular suele
    // poner la primera letra en mayúscula.
    public static String normalizarEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }

    public int getId() {
        return id;
    }

    public String getNombre() {
        return nombre;
    }

    public String getApellido() {
        return apellido;
    }

    public String getEmail() {
        return email;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public Rol getRol() {
        return rol;
    }

    public boolean isActivo() {
        return activo;
    }

    public boolean isDebeCambiarPassword() {
        return debeCambiarPassword;
    }

    public int getIntentosFallidos() {
        return intentosFallidos;
    }

    public Instant getBloqueadoHasta() {
        return bloqueadoHasta;
    }

    public boolean isBloqueoManual() {
        return bloqueoManual;
    }

    // Bloqueado a mano, o por el bloqueo automático que todavía no venció.
    public boolean estaBloqueado(Instant ahora) {
        return bloqueoManual || (bloqueadoHasta != null && bloqueadoHasta.isAfter(ahora));
    }

    public void setApellido(String apellido) {
        this.apellido = apellido;
    }

    public void setPasswordHash(String passwordHash) {
        this.passwordHash = passwordHash;
    }

    public void setIntentosFallidos(int intentosFallidos) {
        this.intentosFallidos = intentosFallidos;
    }

    public void setBloqueadoHasta(Instant bloqueadoHasta) {
        this.bloqueadoHasta = bloqueadoHasta;
    }

    public void setBloqueoManual(boolean bloqueoManual) {
        this.bloqueoManual = bloqueoManual;
    }

    public void setDebeCambiarPassword(boolean debeCambiarPassword) {
        this.debeCambiarPassword = debeCambiarPassword;
    }
}
