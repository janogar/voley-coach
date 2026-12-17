package com.voleycoach.dto;

// expiraEn: segundos de vida del access token. El refresh token no va en el
// cuerpo: viaja en la cookie voley_refresh.
public record LoginResponse(String accessToken, String tipo, long expiraEn) {
}
