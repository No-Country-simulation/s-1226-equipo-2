package com.fieldflow.backend.config;

import com.fieldflow.backend.ot.OtEstado;
import com.fieldflow.backend.ot.Prioridad;
import com.fieldflow.backend.ot.SyncEstado;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.convert.converter.Converter;

/**
 * Spring convierte query params por nombre de enum (PENDIENTE); el contrato
 * usa valores minúsculos. Jackson ya tiene @JsonCreator, aquí se cubre MVC.
 */
@Configuration
public class EnumConverterConfig {

    @Bean
    public Converter<String, OtEstado> otEstadoConverter() {
        return OtEstado::from;
    }

    @Bean
    public Converter<String, Prioridad> prioridadConverter() {
        return Prioridad::from;
    }

    @Bean
    public Converter<String, SyncEstado> syncEstadoConverter() {
        return SyncEstado::from;
    }
}
