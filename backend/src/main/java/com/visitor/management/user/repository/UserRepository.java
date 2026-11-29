
package com.visitor.management.user.repository;

import com.visitor.management.user.entity.User;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface UserRepository extends JpaRepository<User, UUID> {

        /**
         * Lấy User cùng Role và Permission.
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
        Optional<User> findByIdWithRoles(
                        @Param("userId") UUID userId);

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
                        @Param("roleCode") String roleCode);
}
