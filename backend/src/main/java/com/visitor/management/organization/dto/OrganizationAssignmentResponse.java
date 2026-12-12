
package com.visitor.management.organization.dto;

import com.visitor.management.organization.entity.UserOrganizationUnit;
import com.visitor.management.organization.entity.OrganizationUnit;
import com.visitor.management.user.entity.User;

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

    public static OrganizationAssignmentResponse from(
            UserOrganizationUnit assignment) {

        if (assignment == null) {
            return null;
        }

        User user = assignment.getUser();
        OrganizationUnit unit = assignment.getOrganizationUnit();

        OrganizationAssignmentResponse response =
                new OrganizationAssignmentResponse();

        response.setId(assignment.getId());

        if (user != null) {
            response.setUserId(user.getId());
            response.setUsername(user.getUsername());
            response.setFullName(user.getFullName());
        }

        if (unit != null) {
            response.setOrganizationUnitId(unit.getId());
            response.setOrganizationUnitCode(unit.getUnitCode());
            response.setOrganizationUnitName(unit.getUnitName());
            response.setOrganizationUnitType(unit.getUnitType());
        }

        response.setStatus(assignment.getStatus());
        response.setCreatedAt(assignment.getCreatedAt());
        response.setUpdatedAt(assignment.getUpdatedAt());

        return response;
    }
}
