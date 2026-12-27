package com.fieldflow.backend.ot;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class OtEstadoConverter implements AttributeConverter<OtEstado, String> {

    @Override
    public String convertToDatabaseColumn(OtEstado attribute) {
        return attribute == null ? null : attribute.value();
    }

    @Override
    public OtEstado convertToEntityAttribute(String dbData) {
        return dbData == null ? null : OtEstado.from(dbData);
    }
}
