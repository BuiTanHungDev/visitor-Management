
package com.visitor.management.soldier.dto;

import java.util.UUID;

public record SoldierManagementUnitResponse(
        UUID unitId,
        UUID parentUnitId,
        String unitCode,
        String unitName,
        String unitType,
        String status
) {
}
