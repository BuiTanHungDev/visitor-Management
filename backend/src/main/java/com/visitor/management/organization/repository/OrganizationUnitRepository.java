package com.visitor.management.organization.repository;

import com.visitor.management.organization.entity.OrganizationUnit;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface OrganizationUnitRepository
        extends JpaRepository<OrganizationUnit, UUID> {

    List<OrganizationUnit> findByStatusOrderByUnitNameAsc(String status);

    boolean existsByParentUnit_IdAndStatus(
            UUID parentUnitId,
            String status
    );

    boolean existsByParentUnit_IdAndUnitCodeIgnoreCase(
            UUID parentUnitId,
            String unitCode
    );

    boolean existsByUnitCodeIgnoreCaseAndParentUnitIsNull(
            String unitCode
    );

    boolean existsByParentUnit_IdAndUnitCodeIgnoreCaseAndIdNot(
            UUID parentUnitId,
            String unitCode,
            UUID id
    );

    boolean existsByUnitCodeIgnoreCaseAndParentUnitIsNullAndIdNot(
            String unitCode,
            UUID id
    );
    boolean existsByParentUnit_Id(UUID parentUnitId);
}