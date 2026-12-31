package com.fieldflow.backend.evidencia;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.Optional;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Almacenamiento de evidencias en disco local (ADR de evidencias).
 * Los archivos se guardan con sha256 como nombre (contenido direccionable).
 */
@Component
public class AlmacenEvidencias {

    private final Path raiz;

    public AlmacenEvidencias(@Value("${app.evidencias.dir:var/evidencias}") String dir) {
        this.raiz = Paths.get(dir).toAbsolutePath().normalize();
    }

    public String guardar(byte[] bytes, String sha256Declarado) {
        String nombre = sha256Declarado == null || sha256Declarado.isBlank()
                ? sha256(bytes)
                : sha256Declarado.toLowerCase();
        Path destino = resolverSeguro(nombre);
        try {
            Files.createDirectories(raiz);
            if (!Files.exists(destino)) {
                Files.write(destino, bytes);
            }
            return nombre;
        } catch (IOException ex) {
            throw new IllegalStateException("no se pudo guardar la evidencia", ex);
        }
    }

    public Optional<byte[]> leer(String storagePath) {
        if (storagePath == null || storagePath.isBlank()) {
            return Optional.empty();
        }
        Path destino = raiz.resolve(storagePath).normalize();
        if (!destino.startsWith(raiz) || destino.equals(raiz)) {
            return Optional.empty();
        }
        if (!Files.isRegularFile(destino)) {
            return Optional.empty();
        }
        try {
            return Optional.of(Files.readAllBytes(destino));
        } catch (IOException ex) {
            throw new IllegalStateException("no se pudo leer la evidencia", ex);
        }
    }

    private Path resolverSeguro(String nombre) {
        Path destino = raiz.resolve(nombre).normalize();
        if (!destino.startsWith(raiz) || destino.equals(raiz)) {
            throw new IllegalArgumentException("nombre de evidencia inválido");
        }
        return destino;
    }

    public static String sha256(byte[] bytes) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(bytes));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 no disponible", ex);
        }
    }
}
