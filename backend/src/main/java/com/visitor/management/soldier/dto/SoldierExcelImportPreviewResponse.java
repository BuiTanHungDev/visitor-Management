
package com.visitor.management.soldier.dto;

import java.util.List;

public record SoldierExcelImportPreviewResponse(
        String fileHash,
        int totalRows,
        int validCount,
        int failedCount,
        List<SoldierExcelImportValidRow> validRows,
        List<SoldierExcelImportRowError> errors
) {
}
