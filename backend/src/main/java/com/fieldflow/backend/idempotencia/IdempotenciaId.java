package com.fieldflow.backend.idempotencia;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import java.io.Serializable;
import java.util.Objects;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@Embeddable
public class IdempotenciaId implements Serializable {

    @Column(name = "endpoint", nullable = false, length = 50)
    private String endpoint;

    @Column(name = "clave", nullable = false, length = 128)
    private String clave;

    public IdempotenciaId(String endpoint, String clave) {
        this.endpoint = endpoint;
        this.clave = clave;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof IdempotenciaId other)) {
            return false;
        }
        return Objects.equals(endpoint, other.endpoint) && Objects.equals(clave, other.clave);
    }

    @Override
    public int hashCode() {
        return Objects.hash(endpoint, clave);
    }
}
