
package com.visitor.management.soldier.dto;

import java.util.UUID;

public record AvailableSoldierResponse(
        UUID soldierId,
        String serviceNumber,
        String fullName,
        String rankName,
        String positionTitle,
        UUID unitId,
        String unitName,
        String unitPath
) {
}
