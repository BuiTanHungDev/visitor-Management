
package com.visitor.management.user.controller;

import com.visitor.management.organization.dto.OrganizationAssignmentRequest;
import com.visitor.management.organization.dto.OrganizationAssignmentResponse;
import com.visitor.management.organization.service.OrganizationAssignmentService;
import com.visitor.management.user.dto.CreateUserRequest;
import com.visitor.management.user.dto.ResetPasswordRequest;
import com.visitor.management.user.dto.UpdateUserRequest;
import com.visitor.management.user.dto.UserResponse;
import com.visitor.management.user.service.UserService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/users")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class UserManagementController {

    private final UserService userService;
    private final OrganizationAssignmentService organizationAssignmentService;

    /**
     * Lấy danh sách tài khoản theo nhóm.
     */
    @GetMapping
    public ResponseEntity<Page<UserResponse>> getAllUsers(
            @RequestParam(defaultValue = "ALL") String group,
            Pageable pageable) {

        return ResponseEntity.ok(
                userService.getUsersByGroup(group, pageable)
        );
    }

    /**
     * Lấy thông tin chi tiết tài khoản.
     */
    @GetMapping("/{userId}")
    public ResponseEntity<UserResponse> getUserById(
            @PathVariable UUID userId) {

        return ResponseEntity.ok(
                userService.getUserById(userId)
        );
    }

    /**
     * Tạo tài khoản cán bộ.
     */
    @PostMapping("/staff")
    public ResponseEntity<UserResponse> createStaffUser(
            @Valid @RequestBody CreateUserRequest request) {

        UserResponse response = userService.createUser(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    /**
     * Cập nhật thông tin tài khoản.
     */
    @PutMapping("/{userId}")
    public ResponseEntity<UserResponse> updateUser(
            @PathVariable UUID userId,
            @Valid @RequestBody UpdateUserRequest request) {

        return ResponseEntity.ok(
                userService.updateUser(userId, request)
        );
    }

    /**
     * Lấy danh sách đơn vị đang được phân công.
     */
    @GetMapping("/{userId}/organization-assignments")
    public ResponseEntity<List<OrganizationAssignmentResponse>>
            getOrganizationAssignments(
                    @PathVariable UUID userId) {

        return ResponseEntity.ok(
                organizationAssignmentService.getAssignments(userId)
        );
    }

    /**
     * Phân công đơn vị cho cán bộ COORDINATOR.
     */
    @PostMapping("/{userId}/organization-assignments")
    public ResponseEntity<List<OrganizationAssignmentResponse>>
            assignOrganizationUnit(
                    @PathVariable UUID userId,
                    @Valid @RequestBody OrganizationAssignmentRequest request) {

        return ResponseEntity.ok(
                organizationAssignmentService.assignOrganizationUnit(
                        userId,
                        request
                )
        );
    }

    /**
     * Thu hồi phân công đơn vị.
     */
    @DeleteMapping("/{userId}/organization-assignments/{assignmentId}")
    public ResponseEntity<List<OrganizationAssignmentResponse>>
            revokeOrganizationAssignment(
                    @PathVariable UUID userId,
                    @PathVariable UUID assignmentId) {

        return ResponseEntity.ok(
                organizationAssignmentService.revokeAssignment(
                        userId,
                        assignmentId
                )
        );
    }

    /**
     * Khóa tài khoản.
     */
    @PatchMapping("/{userId}/lock")
    public ResponseEntity<UserResponse> lockUser(
            @PathVariable UUID userId) {

        return ResponseEntity.ok(
                userService.lockUser(userId)
        );
    }

    /**
     * Mở khóa tài khoản.
     */
    @PatchMapping("/{userId}/unlock")
    public ResponseEntity<UserResponse> unlockUser(
            @PathVariable UUID userId) {

        return ResponseEntity.ok(
                userService.unlockUser(userId)
        );
    }

    /**
     * ADMIN đặt lại mật khẩu.
     */
    @PostMapping("/{userId}/reset-password")
    public ResponseEntity<Void> resetPassword(
            @PathVariable UUID userId,
            @Valid @RequestBody ResetPasswordRequest request) {

        userService.resetPassword(userId, request);

        return ResponseEntity.noContent().build();
    }
}
