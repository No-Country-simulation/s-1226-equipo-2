package com.fieldflow.backend.ot;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class PrioridadConverter implements AttributeConverter<Prioridad, String> {

    @Override
    public String convertToDatabaseColumn(Prioridad attribute) {
        return attribute == null ? null : attribute.value();
    }

    @Override
    public Prioridad convertToEntityAttribute(String dbData) {
        return dbData == null ? null : Prioridad.from(dbData);
    }
}
