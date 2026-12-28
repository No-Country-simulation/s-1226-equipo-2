package com.fieldflow.backend.ejecucion;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class TipoChecklistItemConverter implements AttributeConverter<TipoChecklistItem, String> {

    @Override
    public String convertToDatabaseColumn(TipoChecklistItem attribute) {
        return attribute == null ? null : attribute.value();
    }

    @Override
    public TipoChecklistItem convertToEntityAttribute(String dbData) {
        return dbData == null ? null : TipoChecklistItem.from(dbData);
    }
}
