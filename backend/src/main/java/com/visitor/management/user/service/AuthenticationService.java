
package com.visitor.management.user.service;

import com.visitor.management.security.service.AuthSessionService;
import com.visitor.management.security.service.JwtService;
import com.visitor.management.user.dto.CurrentUserResponse;
import com.visitor.management.user.dto.LoginRequest;
import com.visitor.management.user.dto.LoginResponse;
import com.visitor.management.user.entity.User;
import com.visitor.management.user.repository.UserRepository;
import com.visitor.management.visitor.repository.VisitorRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Locale;
import java.util.UUID;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AuthenticationService {

        private final UserRepository userRepository;
        private final VisitorRepository visitorRepository;
        private final PasswordEncoder passwordEncoder;
        private final JwtService jwtService;
        private final AuthSessionService authSessionService;

        @Transactional
        public LoginResponse authenticate(LoginRequest request) {

                String identifier = request.getIdentifier().trim();

                User user = findUserByIdentifier(identifier);

                if (!passwordEncoder.matches(
                                request.getPassword(),
                                user.getPasswordHash())) {

                        throw new BadCredentialsException(
                                        "Tên đăng nhập hoặc mật khẩu không chính xác");
                }

                if (!"ACTIVE".equals(user.getStatus())) {
                        throw new BadCredentialsException(
                                        "Tên đăng nhập hoặc mật khẩu không chính xác");
                }

                user.setLastLoginAt(Instant.now());

                User authenticatedUser = userRepository.save(user);

                // Tạo phiên đăng nhập trước khi cấp Access Token.
                AuthSessionService.CreatedSession session = authSessionService.createSession(authenticatedUser.getId());

                // Access Token được gắn với Session ID.
                String accessToken = jwtService.generateAccessToken(
                                authenticatedUser,
                                session.sessionId());

                return LoginResponse.builder()
                                .userId(authenticatedUser.getId())
                                .username(authenticatedUser.getUsername())
                                .fullName(authenticatedUser.getFullName())
                                .email(authenticatedUser.getEmail())
                                .status(authenticatedUser.getStatus())
                                .lastLoginAt(authenticatedUser.getLastLoginAt())
                                .accessToken(accessToken)
                                .tokenType("Bearer")
                                .expiresIn(jwtService.getExpirationSeconds())
                                .refreshToken(session.refreshToken())
                                .build();
        }

        public CurrentUserResponse getCurrentUser(User user) {

                UUID visitorId = visitorRepository.findByUserId(user.getId())
                                .map(visitor -> visitor.getId())
                                .orElse(null);

                return CurrentUserResponse.from(user, visitorId);
        }

        private User findUserByIdentifier(String identifier) {

                String normalizedIdentifier = identifier.trim();

                String normalizedEmail = normalizedIdentifier
                                .toLowerCase(Locale.ROOT);

                return userRepository.findByUsernameIgnoreCase(normalizedIdentifier)
                                .or(() -> userRepository.findByEmailIgnoreCase(normalizedEmail))
                                .or(() -> userRepository.findByPhone(normalizedIdentifier))
                                .orElseThrow(() -> new BadCredentialsException(
                                                "Tên đăng nhập, email hoặc số điện thoại không chính xác"));
        }

        @Transactional
        public RefreshedAuthentication refresh(String refreshToken) {

                AuthSessionService.RotatedSession rotatedSession = authSessionService.rotateRefreshToken(refreshToken);

                if (rotatedSession == null) {
                        throw new BadCredentialsException(
                                        "Refresh Token không hợp lệ hoặc phiên đăng nhập đã hết hạn");
                }

                User user = userRepository.findById(rotatedSession.userId())
                                .orElseThrow(() -> new BadCredentialsException(
                                                "Tài khoản không còn tồn tại"));

                String accessToken = jwtService.generateAccessToken(
                                user,
                                rotatedSession.sessionId());

                return new RefreshedAuthentication(
                                accessToken,
                                rotatedSession.refreshToken(),
                                jwtService.getExpirationSeconds());
        }

        public record RefreshedAuthentication(
                        String accessToken,
                        String refreshToken,
                        long expiresIn) {
        }

}
