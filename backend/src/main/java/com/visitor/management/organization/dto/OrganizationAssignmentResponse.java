
package com.visitor.management.organization.dto;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.OffsetDateTime;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
public class OrganizationAssignmentResponse {

    private UUID id;

    private UUID userId;
    private String username;
    private String fullName;

    private UUID organizationUnitId;
    private String organizationUnitCode;
    private String organizationUnitName;
    private String organizationUnitType;

    private String status;

    private OffsetDateTime createdAt;
    private OffsetDateTime updatedAt;
}
