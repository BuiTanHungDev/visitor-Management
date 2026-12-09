package com.visitor.management.soldier.dto;

import java.util.List;

public record SoldierExcelImportResponse(
        int totalRows,
        int successCount,
        int failedCount,
        List<SoldierExcelImportRowError> errors
) {
}