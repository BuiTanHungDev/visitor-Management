package com.visitor.management.soldier.dto;

public record SoldierExcelImportRowError(
        int rowNumber,
        String fullName,
        String reason
) {
}