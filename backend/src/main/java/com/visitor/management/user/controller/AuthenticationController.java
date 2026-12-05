package com.visitor.management.user.controller;

import com.visitor.management.security.service.TokenRevocationService;
import com.visitor.management.user.dto.ChangePasswordRequest;
import com.visitor.management.user.dto.CurrentUserResponse;
import com.visitor.management.user.dto.LoginRequest;
import com.visitor.management.user.dto.LoginResponse;
import com.visitor.management.user.dto.LogoutResponse;
import com.visitor.management.user.dto.UpdateUserRequest;
import com.visitor.management.user.dto.UserResponse;
import com.visitor.management.user.entity.User;
import com.visitor.management.user.service.AuthenticationService;
import com.visitor.management.user.service.UserService;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthenticationController {

    private final AuthenticationService authenticationService;
    private final TokenRevocationService tokenRevocationService;
    private final UserService userService;

    /**
     * API đăng nhập bằng username, email hoặc số điện thoại.
     */
    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(
            @Valid @RequestBody LoginRequest request) {

        LoginResponse response = authenticationService.authenticate(request);

        return ResponseEntity
                .status(HttpStatus.OK)
                .body(response);
    }

    /**
     * Lấy thông tin tài khoản đang đăng nhập.
     */
    @GetMapping("/me")
    public ResponseEntity<CurrentUserResponse> getCurrentUser(
            @AuthenticationPrincipal User user) {

        CurrentUserResponse response =
                authenticationService.getCurrentUser(user);

        return ResponseEntity.ok(response);
    }

    /**
     * Cập nhật thông tin cá nhân của tài khoản đang đăng nhập.
     */
    @PutMapping("/me")
    public ResponseEntity<UserResponse> updateCurrentUser(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody UpdateUserRequest request) {

        UserResponse response = userService.updateUser(
                user.getId(),
                request
        );

        return ResponseEntity.ok(response);
    }

    /**
     * Đổi mật khẩu của tài khoản đang đăng nhập.
     */
    @PutMapping("/change-password")
    public ResponseEntity<Void> changePassword(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody ChangePasswordRequest request) {

        userService.changePassword(
                user.getId(),
                request
        );

        return ResponseEntity.noContent().build();
    }

    /**
     * Đăng xuất và thu hồi Access Token.
     */
    @PostMapping("/logout")
    public ResponseEntity<LogoutResponse> logout(
            @RequestHeader(HttpHeaders.AUTHORIZATION) String authorization) {

        String token = authorization.substring(7);

        tokenRevocationService.revokeToken(token);

        return ResponseEntity.ok(
                new LogoutResponse("Đăng xuất thành công")
        );
    }
}