
package com.visitor.management.organization.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
public class OrganizationAssignmentRequest {

    @NotNull(message = "ID tài khoản không được để trống")
    private UUID userId;

    @NotNull(message = "ID đơn vị không được để trống")
    private UUID organizationUnitId;
}
