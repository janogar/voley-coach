package com.voleycoach.model;

// Lo único que se audita. El cambio de contraseña propio no.
public enum TipoEventoAuditoria {
    LOGIN_FALLIDO,
    BLOQUEO_AUTOMATICO,
    BLOQUEO_MANUAL,
    DESBLOQUEO,
    RESET_PASSWORD,
    ALTA_USUARIO
}
