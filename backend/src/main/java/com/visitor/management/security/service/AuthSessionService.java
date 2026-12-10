
package com.visitor.management.security.service;

import com.visitor.management.security.entity.AuthSession;
import com.visitor.management.security.repository.AuthSessionRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AuthSessionService {

    private static final Duration IDLE_TIMEOUT = Duration.ofMinutes(10);

    private static final Duration SESSION_MAX_LIFETIME = Duration.ofDays(30);

    private static final int REFRESH_TOKEN_BYTES = 64;

    private final AuthSessionRepository authSessionRepository;

    private final SecureRandom secureRandom = new SecureRandom();

    /**
     * Tạo phiên đăng nhập mới.
     *
     * Chỉ trả Refresh Token nguyên bản cho phía gọi.
     * Database chỉ lưu SHA-256 hash.
     */
    @Transactional
    public CreatedSession createSession(UUID userId) {

        Instant now = Instant.now();

        String refreshToken = generateRefreshToken();

        AuthSession session = new AuthSession();
        session.setId(UUID.randomUUID());
        session.setUserId(userId);
        session.setRefreshTokenHash(hashToken(refreshToken));
        session.setCreatedAt(now);
        session.setLastActivityAt(now);
        session.setExpiresAt(now.plus(SESSION_MAX_LIFETIME));

        AuthSession savedSession = authSessionRepository.save(session);

        return new CreatedSession(
                savedSession.getId(),
                refreshToken,
                savedSession.getExpiresAt());
    }

    /**
     * Kiểm tra Refresh Token và tìm phiên tương ứng.
     */
    @Transactional(readOnly = true)
    public AuthSession validateRefreshToken(String refreshToken) {

        if (refreshToken == null || refreshToken.isBlank()) {
            throw new IllegalStateException("Refresh Token không hợp lệ");
        }

        String tokenHash = hashToken(refreshToken);

        AuthSession session = authSessionRepository
                .findByRefreshTokenHashAndRevokedAtIsNull(tokenHash)
                .orElseThrow(() -> new IllegalStateException("Phiên đăng nhập không tồn tại hoặc đã bị thu hồi"));

        validateSession(session);

        return session;
    }

    /**
     * Ghi nhận hoạt động thực tế của người dùng.
     *
     * Trả về false nếu phiên đã hết hạn hoặc không còn hợp lệ.
     * Không ném exception sau khi cập nhật revoked_at,
     * tránh rollback transaction.
     */
    @Transactional
    public boolean recordActivity(UUID sessionId, UUID userId) {

        AuthSession session = authSessionRepository
                .findByIdAndUserIdAndRevokedAtIsNull(sessionId, userId)
                .orElse(null);

        if (session == null) {
            return false;
        }

        Instant now = Instant.now();

        Instant idleDeadline = session.getLastActivityAt()
                .plus(IDLE_TIMEOUT);

        boolean expired = !session.getExpiresAt().isAfter(now);
        boolean idle = !idleDeadline.isAfter(now);

        if (expired || idle) {
            session.setRevokedAt(now);
            authSessionRepository.save(session);
            return false;
        }

        session.setLastActivityAt(now);
        authSessionRepository.save(session);

        return true;
    }

    @Transactional
    public RotatedSession rotateRefreshToken(String refreshToken) {
        if (refreshToken == null || refreshToken.isBlank()) {
            return null;
        }

        String tokenHash = hashToken(refreshToken);

        AuthSession session = authSessionRepository
                .findActiveByRefreshTokenHashForUpdate(tokenHash)
                .orElse(null);

        if (session == null) {
            return null;
        }

        Instant now = Instant.now();

        Instant idleDeadline = session.getLastActivityAt()
                .plus(IDLE_TIMEOUT);

        boolean sessionExpired = !session.getExpiresAt().isAfter(now);
        boolean idleExpired = !idleDeadline.isAfter(now);

        if (sessionExpired || idleExpired) {
            session.setRevokedAt(now);
            authSessionRepository.save(session);
            return null;
        }

        // Sinh Refresh Token mới.
        String newRefreshToken = generateRefreshToken();

        // Chỉ lưu SHA-256 hash trong database.
        session.setRefreshTokenHash(hashToken(newRefreshToken));

        authSessionRepository.save(session);

        return new RotatedSession(
                session.getId(),
                session.getUserId(),
                newRefreshToken,
                session.getExpiresAt());
    }

    /**
     * Kết quả sau khi xoay vòng Refresh Token thành công.
     */
    public record RotatedSession(
            UUID sessionId,
            UUID userId,
            String refreshToken,
            Instant expiresAt) {
    }

    /**
     * Thu hồi một phiên đăng nhập.
     */
    @Transactional
    public void revokeSession(UUID sessionId, UUID userId) {

        AuthSession session = authSessionRepository
                .findByIdAndUserIdAndRevokedAtIsNull(sessionId, userId)
                .orElse(null);

        if (session != null) {
            revokeSession(session);
        }
    }

    /**
     * Thu hồi toàn bộ phiên đang hoạt động của tài khoản.
     */
    @Transactional
    public void revokeAllSessions(UUID userId) {

        var sessions = authSessionRepository
                .findAllByUserIdAndRevokedAtIsNull(userId);

        Instant now = Instant.now();

        for (AuthSession session : sessions) {
            session.setRevokedAt(now);
        }

        authSessionRepository.saveAll(sessions);
    }

    /**
     * Kiểm tra trạng thái phiên.
     */
    private void validateSession(AuthSession session) {

        Instant now = Instant.now();

        if (session.isRevoked()) {
            throw new IllegalStateException(
                    "Phiên đăng nhập đã bị thu hồi");
        }

        if (session.isExpired()) {
            throw new IllegalStateException(
                    "Phiên đăng nhập đã hết hạn");
        }

        Instant idleDeadline = session.getLastActivityAt()
                .plus(IDLE_TIMEOUT);

        if (!now.isBefore(idleDeadline)) {
            throw new IllegalStateException(
                    "Phiên đăng nhập đã hết hạn do không hoạt động trong 10 phút");
        }
    }

    /**
     * Thu hồi phiên nội bộ.
     */
    private void revokeSession(AuthSession session) {
        session.setRevokedAt(Instant.now());
        authSessionRepository.save(session);
    }

    /**
     * Sinh Refresh Token ngẫu nhiên an toàn.
     */
    private String generateRefreshToken() {

        byte[] randomBytes = new byte[REFRESH_TOKEN_BYTES];

        secureRandom.nextBytes(randomBytes);

        return Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(randomBytes);
    }

    /**
     * Tạo SHA-256 hash của Refresh Token.
     */
    private String hashToken(String token) {

        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");

            byte[] hash = digest.digest(
                    token.getBytes(StandardCharsets.UTF_8));

            return java.util.HexFormat.of().formatHex(hash);

        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException(
                    "Không hỗ trợ thuật toán SHA-256",
                    exception);
        }
    }

    /**
     * Kiểm tra phiên của Access Token.
     *
     * Không cập nhật lastActivityAt.
     * Nếu phiên hết hạn hoặc quá 10 phút không hoạt động,
     * tự động đánh dấu thu hồi và trả về false.
     */
    @Transactional
    public boolean isAccessSessionActive(UUID sessionId, UUID userId) {

        AuthSession session = authSessionRepository
                .findByIdAndUserIdAndRevokedAtIsNull(sessionId, userId)
                .orElse(null);

        if (session == null) {
            return false;
        }

        Instant now = Instant.now();

        Instant idleDeadline = session.getLastActivityAt()
                .plus(IDLE_TIMEOUT);

        boolean expired = !session.getExpiresAt().isAfter(now);

        boolean idle = !idleDeadline.isAfter(now);

        if (expired || idle) {
            session.setRevokedAt(now);
            authSessionRepository.save(session);
            return false;
        }

        return true;
    }

    /**
     * Kết quả khi tạo phiên đăng nhập.
     */
    public record CreatedSession(
            UUID sessionId,
            String refreshToken,
            Instant expiresAt) {
    }
}
