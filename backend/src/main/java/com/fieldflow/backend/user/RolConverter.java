package com.fieldflow.backend.user;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class RolConverter implements AttributeConverter<Rol, String> {

    @Override
    public String convertToDatabaseColumn(Rol attribute) {
        return attribute == null ? null : attribute.value();
    }

    @Override
    public Rol convertToEntityAttribute(String dbData) {
        return dbData == null ? null : Rol.from(dbData);
    }
}
