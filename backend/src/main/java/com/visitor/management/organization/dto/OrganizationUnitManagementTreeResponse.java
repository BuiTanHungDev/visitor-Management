package com.visitor.management.organization.dto;

import java.util.List;
import java.util.UUID;

public record OrganizationUnitManagementTreeResponse(
        UUID unitId,
        UUID parentUnitId,
        String unitCode,
        String unitName,
        String unitType,
        String description,
        String status,
        List<OrganizationUnitManagementTreeResponse> children
) {
}