package com.fieldflow.backend.evidencia;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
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
        this.raiz = Paths.get(dir);
    }

    public String guardar(byte[] bytes, String sha256Declarado) {
        String nombre = sha256Declarado == null || sha256Declarado.isBlank()
                ? sha256(bytes)
                : sha256Declarado.toLowerCase();
        try {
            Files.createDirectories(raiz);
            Path destino = raiz.resolve(nombre);
            if (!Files.exists(destino)) {
                Files.write(destino, bytes);
            }
            return nombre;
        } catch (IOException ex) {
            throw new IllegalStateException("no se pudo guardar la evidencia", ex);
        }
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
