
package com.visitor.management.user.repository;

import com.visitor.management.user.entity.User;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface UserRepository extends JpaRepository<User, UUID> {

    /**
     * Lấy User cùng Role và Permission theo ID.
     */
    @Query("""
            SELECT DISTINCT u
            FROM User u
            LEFT JOIN FETCH u.userRoles ur
            LEFT JOIN FETCH ur.role r
            LEFT JOIN FETCH r.rolePermissions rp
            LEFT JOIN FETCH rp.permission
            WHERE u.id = :userId
            """)
    Optional<User> findByIdWithRoles(@Param("userId") UUID userId);

    /**
     * Lấy danh sách tài khoản theo một vai trò.
     */
    @Query(
        value = """
                SELECT u
                FROM User u
                WHERE EXISTS (
                    SELECT ur.id
                    FROM UserRole ur
                    WHERE ur.user = u
                      AND ur.role.code = :roleCode
                )
                """,
        countQuery = """
                SELECT COUNT(u)
                FROM User u
                WHERE EXISTS (
                    SELECT ur.id
                    FROM UserRole ur
                    WHERE ur.user = u
                      AND ur.role.code = :roleCode
                )
                """
    )
    Page<User> findUsersByRoleCode(
            @Param("roleCode") String roleCode,
            Pageable pageable
    );

    /**
     * Lấy các tài khoản đang hoạt động theo vai trò.
     */
    @Query("""
            SELECT DISTINCT u
            FROM User u
            WHERE u.status = 'ACTIVE'
              AND EXISTS (
                  SELECT ur.id
                  FROM UserRole ur
                  WHERE ur.user = u
                    AND ur.role.code = :roleCode
              )
            """)
    List<User> findActiveUsersByRoleCode(
            @Param("roleCode") String roleCode
    );

    /**
     * Lấy danh sách tài khoản có ít nhất một vai trò trong danh sách.
     */
    @Query(
        value = """
                SELECT u
                FROM User u
                WHERE EXISTS (
                    SELECT ur.id
                    FROM UserRole ur
                    WHERE ur.user = u
                      AND ur.role.code IN :roleCodes
                )
                """,
        countQuery = """
                SELECT COUNT(u)
                FROM User u
                WHERE EXISTS (
                    SELECT ur.id
                    FROM UserRole ur
                    WHERE ur.user = u
                      AND ur.role.code IN :roleCodes
                )
                """
    )
    Page<User> findUsersByRoleCodes(
            @Param("roleCodes") Collection<String> roleCodes,
            Pageable pageable
    );

    Optional<User> findByUsernameIgnoreCase(String username);

    Optional<User> findByEmailIgnoreCase(String email);

    boolean existsByUsernameIgnoreCase(String username);

    boolean existsByEmailIgnoreCase(String email);

    Optional<User> findByPhone(String phone);

    boolean existsByPhone(String phone);

    @Query("""
            SELECT CASE WHEN COUNT(ur) > 0 THEN true ELSE false END
            FROM UserRole ur
            WHERE ur.user.id = :userId
              AND ur.role.code = :roleCode
            """)
    boolean existsUserWithRole(
            @Param("userId") UUID userId,
            @Param("roleCode") String roleCode
    );
}
