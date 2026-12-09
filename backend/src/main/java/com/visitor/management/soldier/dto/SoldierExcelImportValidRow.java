package com.visitor.management.soldier.dto;

public record SoldierExcelImportValidRow(
        int rowNumber,
        String fullName,
        String rankName,
        String positionTitle,
        String unitPath,
        String unitName
) {
}