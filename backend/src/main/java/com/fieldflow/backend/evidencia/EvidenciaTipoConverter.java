package com.fieldflow.backend.evidencia;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class EvidenciaTipoConverter implements AttributeConverter<EvidenciaTipo, String> {

    @Override
    public String convertToDatabaseColumn(EvidenciaTipo attribute) {
        return attribute == null ? null : attribute.value();
    }

    @Override
    public EvidenciaTipo convertToEntityAttribute(String dbData) {
        return dbData == null ? null : EvidenciaTipo.from(dbData);
    }
}
