package com.visitor.management.user.controller;

import com.visitor.management.user.dto.CreateUserRequest;
import com.visitor.management.user.dto.ResetPasswordRequest;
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

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/users")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class UserManagementController {

    private final UserService userService;

    /**
     * Lấy danh sách tài khoản theo nhóm.
     *
     * group:
     * ALL      - Tất cả tài khoản
     * RELATIVE - Thân nhân quân nhân
     * STAFF    - Cán bộ đơn vị
     */
    @GetMapping
    public ResponseEntity<Page<UserResponse>> getAllUsers(
            @RequestParam(defaultValue = "ALL") String group,
            Pageable pageable
    ) {
        return ResponseEntity.ok(
                userService.getUsersByGroup(group, pageable)
        );
    }

    @GetMapping("/{userId}")
    public ResponseEntity<UserResponse> getUserById(
            @PathVariable UUID userId
    ) {
        return ResponseEntity.ok(userService.getUserById(userId));
    }

    @PostMapping("/staff")
    public ResponseEntity<UserResponse> createStaffUser(
            @Valid @RequestBody CreateUserRequest request
    ) {
        UserResponse response = userService.createUser(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    @PostMapping("/{userId}/reset-password")
    public ResponseEntity<Void> resetPassword(
            @PathVariable UUID userId,
            @Valid @RequestBody ResetPasswordRequest request
    ) {
        userService.resetPassword(userId, request);

        return ResponseEntity.noContent().build();
    }
}