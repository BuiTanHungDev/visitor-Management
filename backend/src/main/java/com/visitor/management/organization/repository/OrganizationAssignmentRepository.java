package com.visitor.management.organization.repository;

import com.visitor.management.organization.entity.UserOrganizationUnit;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface OrganizationAssignmentRepository
        extends JpaRepository<UserOrganizationUnit, UUID> {

    List<UserOrganizationUnit>
    findByUser_IdAndStatusOrderByOrganizationUnit_UnitCodeAsc(
            UUID userId,
            String status
    );
}