
package com.visitor.management.security.repository;

import com.visitor.management.security.entity.AuthSession;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AuthSessionRepository extends JpaRepository<AuthSession, UUID> {

    Optional<AuthSession> findByRefreshTokenHash(String refreshTokenHash);

    Optional<AuthSession> findByRefreshTokenHashAndRevokedAtIsNull(
            String refreshTokenHash
    );

    Optional<AuthSession> findByIdAndUserIdAndRevokedAtIsNull(
            UUID id,
            UUID userId
    );

    List<AuthSession> findAllByUserIdAndRevokedAtIsNull(UUID userId);

    /**
     * Khóa bản ghi trong quá trình xoay vòng Refresh Token,
     * tránh trường hợp hai request sử dụng cùng một token đồng thời.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT s
            FROM AuthSession s
            WHERE s.refreshTokenHash = :tokenHash
              AND s.revokedAt IS NULL
            """)
    Optional<AuthSession> findActiveByRefreshTokenHashForUpdate(
            @Param("tokenHash") String tokenHash
    );
}
