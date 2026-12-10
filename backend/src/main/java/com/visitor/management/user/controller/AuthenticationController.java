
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

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;
import com.visitor.management.security.service.AuthSessionService;
import com.visitor.management.security.service.JwtService;

import java.util.UUID;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.time.Duration;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthenticationController {

        private static final String REFRESH_COOKIE_NAME = "refreshToken";

        private static final String REFRESH_COOKIE_PATH = "/api/v1/auth";

        private static final Duration REFRESH_COOKIE_MAX_AGE = Duration.ofDays(30);

        private final AuthenticationService authenticationService;
        private final TokenRevocationService tokenRevocationService;
        private final UserService userService;
        private final AuthSessionService authSessionService;
        private final JwtService jwtService;

        @PostMapping("/login")
        public ResponseEntity<LoginResponse> login(
                        @Valid @RequestBody LoginRequest request,
                        HttpServletRequest httpRequest) {

                LoginResponse response = authenticationService.authenticate(request);

                ResponseCookie refreshCookie = ResponseCookie
                                .from(REFRESH_COOKIE_NAME, response.getRefreshToken())
                                .httpOnly(true)
                                .secure(httpRequest.isSecure())
                                .sameSite("Lax")
                                .path(REFRESH_COOKIE_PATH)
                                .maxAge(REFRESH_COOKIE_MAX_AGE)
                                .build();

                return ResponseEntity.status(HttpStatus.OK)
                                .header(HttpHeaders.SET_COOKIE, refreshCookie.toString())
                                .body(response);
        }

        /**
         * Ghi nhận hoạt động thực tế của người dùng.
         *
         * Endpoint này chỉ được gọi khi frontend xác định
         * người dùng có thao tác thực tế.
         */
        @PostMapping("/activity")
        public ResponseEntity<Void> recordActivity(
                        @AuthenticationPrincipal User user,
                        @RequestHeader(HttpHeaders.AUTHORIZATION) String authorization) {

                String token = authorization.substring(7);

                UUID sessionId = jwtService.extractSessionId(token);

                boolean recorded = authSessionService.recordActivity(
                                sessionId,
                                user.getId());

                if (!recorded) {
                        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
                }

                return ResponseEntity.noContent().build();
        }

        @PostMapping("/refresh")
        public ResponseEntity<?> refresh(
                        @CookieValue(name = "refreshToken", required = false) String refreshToken,
                        HttpServletRequest request,
                        HttpServletResponse response) {
                if (refreshToken == null || refreshToken.isBlank()) {
                        clearRefreshCookie(request, response);
                        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
                }

                try {
                        AuthenticationService.RefreshedAuthentication result = authenticationService
                                        .refresh(refreshToken);

                        ResponseCookie cookie = ResponseCookie
                                        .from("refreshToken", result.refreshToken())
                                        .httpOnly(true)
                                        .secure(request.isSecure())
                                        .path("/api/v1/auth")
                                        .sameSite("Lax")
                                        .maxAge(Duration.ofDays(30))
                                        .build();

                        response.addHeader(
                                        HttpHeaders.SET_COOKIE,
                                        cookie.toString());

                        return ResponseEntity.ok(Map.of(
                                        "accessToken", result.accessToken(),
                                        "tokenType", "Bearer",
                                        "expiresIn", result.expiresIn()));

                } catch (org.springframework.security.authentication.BadCredentialsException exception) {
                        clearRefreshCookie(request, response);
                        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
                }
        }

        private void clearRefreshCookie(
                        HttpServletRequest request,
                        HttpServletResponse response) {
                ResponseCookie cookie = ResponseCookie
                                .from("refreshToken", "")
                                .httpOnly(true)
                                .secure(request.isSecure())
                                .path("/api/v1/auth")
                                .sameSite("Lax")
                                .maxAge(Duration.ZERO)
                                .build();

                response.addHeader(
                                HttpHeaders.SET_COOKIE,
                                cookie.toString());
        }

        @GetMapping("/me")
        public ResponseEntity<CurrentUserResponse> getCurrentUser(
                        @AuthenticationPrincipal User user) {

                CurrentUserResponse response = authenticationService.getCurrentUser(user);

                return ResponseEntity.ok(response);
        }

        @PutMapping("/me")
        public ResponseEntity<UserResponse> updateCurrentUser(
                        @AuthenticationPrincipal User user,
                        @Valid @RequestBody UpdateUserRequest request) {

                UserResponse response = userService.updateUser(
                                user.getId(),
                                request);

                return ResponseEntity.ok(response);
        }

        @PutMapping("/change-password")
        public ResponseEntity<Void> changePassword(
                        @AuthenticationPrincipal User user,
                        @Valid @RequestBody ChangePasswordRequest request) {

                userService.changePassword(user.getId(), request);

                return ResponseEntity.noContent().build();
        }

        @PostMapping("/logout")
        public ResponseEntity<LogoutResponse> logout(
                        @RequestHeader(HttpHeaders.AUTHORIZATION) String authorization) {

                String token = authorization.substring(7);

                tokenRevocationService.revokeToken(token);

                ResponseCookie clearCookie = ResponseCookie
                                .from(REFRESH_COOKIE_NAME, "")
                                .httpOnly(true)
                                .secure(false)
                                .sameSite("Lax")
                                .path(REFRESH_COOKIE_PATH)
                                .maxAge(Duration.ZERO)
                                .build();

                return ResponseEntity.ok()
                                .header(HttpHeaders.SET_COOKIE, clearCookie.toString())
                                .body(new LogoutResponse("Đăng xuất thành công"));
        }
}
