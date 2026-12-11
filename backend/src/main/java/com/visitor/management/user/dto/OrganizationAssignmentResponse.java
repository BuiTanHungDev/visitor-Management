package com.visitor.management.user.dto;

import com.visitor.management.organization.entity.OrganizationUnit;
import lombok.Builder;
import lombok.Getter;

import java.util.UUID;

@Getter
@Builder
public class OrganizationAssignmentResponse {

    private UUID id;
    private String unitCode;
    private String unitName;
    private String unitType;

    public static OrganizationAssignmentResponse from(
            OrganizationUnit unit) {

        return OrganizationAssignmentResponse.builder()
                .id(unit.getId())
                .unitCode(unit.getUnitCode())
                .unitName(unit.getUnitName())
                .unitType(unit.getUnitType())
                .build();
    }
}