package com.visitor.management.soldier.service;

import com.visitor.management.soldier.dto.AvailableSoldierResponse;
import com.visitor.management.soldier.entity.Soldier;
import com.visitor.management.soldier.repository.SoldierRepository;
import com.visitor.management.user.entity.User;
import com.visitor.management.visitor.dto.RelatedVisitorResponse;
import com.visitor.management.visitor.entity.Visitor;
import com.visitor.management.visitor.entity.VisitorSoldierRelationship;
import com.visitor.management.visitor.repository.VisitorRepository;
import com.visitor.management.visitor.repository.VisitorSoldierRelationshipRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class SoldierQueryService {

    private static final String ACTIVE = "ACTIVE";

    private final SoldierRepository soldierRepository;
    private final VisitorRepository visitorRepository;
    private final VisitorSoldierRelationshipRepository relationshipRepository;

    /**
     * Lấy danh sách quân nhân ACTIVE có quan hệ ACTIVE
     * với thân nhân đang đăng nhập.
     */
    public List<AvailableSoldierResponse> getAvailableSoldiers(User currentUser) {

        Visitor currentVisitor = getCurrentVisitor(currentUser);

        List<VisitorSoldierRelationship> relationships =
                relationshipRepository
                        .findByVisitor_IdAndStatusAndSoldier_StatusOrderBySoldier_FullNameAsc(
                                currentVisitor.getId(),
                                ACTIVE,
                                ACTIVE
                        );

        return relationships.stream()
                .map(VisitorSoldierRelationship::getSoldier)
                .map(this::toAvailableSoldierResponse)
                .toList();
    }

    /**
     * Lấy danh sách thân nhân ACTIVE có quan hệ ACTIVE
     * với quân nhân được chọn.
     *
     * Chỉ cho phép truy cập nếu thân nhân hiện tại
     * cũng có quan hệ ACTIVE với quân nhân đó.
     */
    public List<RelatedVisitorResponse> getRelatedVisitors(
            UUID soldierId,
            User currentUser
    ) {

        Visitor currentVisitor = getCurrentVisitor(currentUser);

        boolean hasAccess =
                relationshipRepository
                        .existsByVisitor_IdAndSoldier_IdAndStatusAndSoldier_Status(
                                currentVisitor.getId(),
                                soldierId,
                                ACTIVE,
                                ACTIVE
                        );

        if (!hasAccess) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Bạn không có quyền xem danh sách thân nhân của quân nhân này."
            );
        }

        List<VisitorSoldierRelationship> relationships =
                relationshipRepository
                        .findBySoldier_IdAndStatusAndVisitor_StatusOrderByVisitor_FullNameAsc(
                                soldierId,
                                ACTIVE,
                                ACTIVE
                        );

        return relationships.stream()
                .map(this::toRelatedVisitorResponse)
                .toList();
    }

    private Visitor getCurrentVisitor(User currentUser) {

        return visitorRepository.findByUserId(currentUser.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy hồ sơ thân nhân của tài khoản."
                ));
    }

    private AvailableSoldierResponse toAvailableSoldierResponse(Soldier soldier) {

        return new AvailableSoldierResponse(
                soldier.getId(),
                soldier.getServiceNumber(),
                soldier.getFullName(),
                soldier.getRankName(),
                soldier.getPositionTitle()
        );
    }

    private RelatedVisitorResponse toRelatedVisitorResponse(
            VisitorSoldierRelationship relationship
    ) {

        Visitor visitor = relationship.getVisitor();

        return new RelatedVisitorResponse(
                visitor.getId(),
                visitor.getFullName(),
                visitor.getPhone(),
                relationship.getRelationshipType(),
                relationship.getNote()
        );
    }
}