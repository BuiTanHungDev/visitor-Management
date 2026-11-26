
package com.visitor.management.visitor.repository;

import com.visitor.management.visitor.entity.VisitorSoldierRelationship;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface VisitorSoldierRelationshipRepository
        extends JpaRepository<VisitorSoldierRelationship, UUID> {

    /**
     * Kiểm tra quan hệ ACTIVE giữa thân nhân và quân nhân ACTIVE.
     */
    boolean existsByVisitor_IdAndSoldier_IdAndStatusAndSoldier_Status(
            UUID visitorId,
            UUID soldierId,
            String relationshipStatus,
            String soldierStatus
    );

    /**
     * Lấy danh sách quan hệ ACTIVE của thân nhân
     * với các quân nhân ACTIVE.
     */
    List<VisitorSoldierRelationship>
    findByVisitor_IdAndStatusAndSoldier_StatusOrderBySoldier_FullNameAsc(
            UUID visitorId,
            String relationshipStatus,
            String soldierStatus
    );
}
