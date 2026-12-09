
package com.visitor.management.soldier.dto;

import java.util.List;

public record SoldierExcelImportFamilyMemberPreview(
        String relationshipType,
        String fullName,
        List<String> phoneNumbers
) {
}
