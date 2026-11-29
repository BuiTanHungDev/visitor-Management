
package com.visitor.management.organization.dto;

import java.util.List;
import java.util.UUID;

public record OrganizationUnitTreeResponse(
        UUID unitId,
        String unitCode,
        String unitName,
        String unitType,
        List<OrganizationUnitTreeResponse> children
) {
}
