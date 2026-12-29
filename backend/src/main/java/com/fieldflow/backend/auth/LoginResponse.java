package com.fieldflow.backend.auth;

import java.time.Instant;

public record LoginResponse(Perfil perfil, Instant expiresAt) {}
