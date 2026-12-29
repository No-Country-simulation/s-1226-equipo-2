package com.fieldflow.backend.conformidad;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class ConformidadResultadoConverter
        implements AttributeConverter<ConformidadResultado, String> {

    @Override
    public String convertToDatabaseColumn(ConformidadResultado attribute) {
        return attribute == null ? null : attribute.value();
    }

    @Override
    public ConformidadResultado convertToEntityAttribute(String dbData) {
        return dbData == null ? null : ConformidadResultado.from(dbData);
    }
}
