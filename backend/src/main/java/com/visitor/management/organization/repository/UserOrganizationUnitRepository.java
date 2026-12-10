package com.visitor.management.organization.repository;

import com.visitor.management.organization.entity.UserOrganizationUnit;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface UserOrganizationUnitRepository
        extends JpaRepository<UserOrganizationUnit, UUID> {

    List<UserOrganizationUnit> findByUser_IdAndStatus(
            UUID userId,
            String status
    );

    boolean existsByUser_IdAndOrganizationUnit_IdAndStatus(
            UUID userId,
            UUID organizationUnitId,
            String status
    );

    List<UserOrganizationUnit> findByOrganizationUnit_IdAndStatus(
            UUID organizationUnitId,
            String status
    );

    Optional<UserOrganizationUnit> findByUser_IdAndOrganizationUnit_Id(
            UUID userId,
            UUID organizationUnitId
    );

    /**
     * Kiểm tra đơn vị có cán bộ đang được phân công hay không.
     */
    boolean existsByOrganizationUnit_IdAndStatus(
            UUID organizationUnitId,
            String status
    );
    boolean existsByOrganizationUnit_Id(UUID organizationUnitId);
}