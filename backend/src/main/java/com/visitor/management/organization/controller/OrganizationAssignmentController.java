
package com.visitor.management.organization.controller;

import com.visitor.management.organization.dto.OrganizationAssignmentRequest;
import com.visitor.management.organization.dto.OrganizationAssignmentResponse;
import com.visitor.management.organization.service.OrganizationAssignmentService;
import com.visitor.management.user.entity.User;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/organization-assignments")
@RequiredArgsConstructor
public class OrganizationAssignmentController {

    private final OrganizationAssignmentService assignmentService;

    /**
     * Phân công cán bộ điều phối phụ trách đơn vị.
     */
    @PostMapping
    @PreAuthorize("hasAuthority('ORGANIZATION_ASSIGNMENT_MANAGE')")
    public ResponseEntity<OrganizationAssignmentResponse> assign(
            @Valid @RequestBody OrganizationAssignmentRequest request) {

        OrganizationAssignmentResponse response =
                assignmentService.assign(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    /**
     * Ngừng phân công cán bộ khỏi đơn vị.
     */
    @PatchMapping("/{assignmentId}/deactivate")
    @PreAuthorize("hasAuthority('ORGANIZATION_ASSIGNMENT_MANAGE')")
    public ResponseEntity<OrganizationAssignmentResponse> deactivate(
            @PathVariable UUID assignmentId) {

        OrganizationAssignmentResponse response =
                assignmentService.deactivate(assignmentId);

        return ResponseEntity.ok(response);
    }

    /**
     * Lấy danh sách đơn vị đang được phân công
     * cho tài khoản hiện tại.
     */
    @GetMapping("/me")
    @PreAuthorize("hasAnyRole('COORDINATOR', 'DUTY_OFFICER')")
    public ResponseEntity<List<OrganizationAssignmentResponse>> getMyAssignments(
            @AuthenticationPrincipal User currentUser) {

        List<OrganizationAssignmentResponse> assignments =
                assignmentService.getAssignments(currentUser.getId());

        return ResponseEntity.ok(assignments);
    }
}
