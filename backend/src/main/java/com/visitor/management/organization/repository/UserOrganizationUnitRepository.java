
package com.visitor.management.organization.repository;

import com.visitor.management.organization.entity.UserOrganizationUnit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;
import java.util.Optional;

@Repository
public interface UserOrganizationUnitRepository
        extends JpaRepository<UserOrganizationUnit, UUID> {

    // Lấy danh sách đơn vị được phân công cho một tài khoản
    List<UserOrganizationUnit> findByUser_IdAndStatus(
            UUID userId,
            String status);

    // Kiểm tra tài khoản có được phân công trực tiếp tại đơn vị không
    boolean existsByUser_IdAndOrganizationUnit_IdAndStatus(
            UUID userId,
            UUID organizationUnitId,
            String status);

    // Lấy danh sách cán bộ được phân công tại một đơn vị
    List<UserOrganizationUnit> findByOrganizationUnit_IdAndStatus(
            UUID organizationUnitId,
            String status);

    // Tìm phân công hiện có theo tài khoản và đơn vị
    Optional<UserOrganizationUnit> findByUser_IdAndOrganizationUnit_Id(
            UUID userId,
            UUID organizationUnitId);
}
