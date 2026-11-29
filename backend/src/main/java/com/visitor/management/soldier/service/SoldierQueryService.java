
package com.visitor.management.soldier.service;

import com.visitor.management.soldier.dto.AvailableSoldierResponse;
import com.visitor.management.soldier.entity.Soldier;
import com.visitor.management.user.entity.User;
import com.visitor.management.visitor.dto.RelatedVisitorResponse;
import com.visitor.management.visitor.entity.Visitor;
import com.visitor.management.visitor.entity.VisitorSoldierRelationship;
import com.visitor.management.visitor.repository.VisitorRepository;
import com.visitor.management.visitor.repository.VisitorSoldierRelationshipRepository;

import com.visitor.management.organization.entity.OrganizationUnit;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class SoldierQueryService {

    private static final String ACTIVE = "ACTIVE";

    private final VisitorRepository visitorRepository;
    private final VisitorSoldierRelationshipRepository relationshipRepository;

    /**
     * Tìm quân nhân ACTIVE có quan hệ ACTIVE
     * với thân nhân đang đăng nhập.
     *
     * Hỗ trợ lọc theo:
     * - Từ khóa: họ tên hoặc mã quân nhân.
     * - Cấp bậc.
     * - Chức vụ.
     * - Đơn vị ở bất kỳ cấp nào trong cây tổ chức.
     */
    public List<AvailableSoldierResponse> getAvailableSoldiers(
            User currentUser,
            String keyword,
            String rankName,
            String positionTitle,
            UUID unitId
    ) {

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
                .filter(soldier -> matchesKeyword(soldier, keyword))
                .filter(soldier -> matchesText(soldier.getRankName(), rankName))
                .filter(soldier -> matchesText(soldier.getPositionTitle(), positionTitle))
                .filter(soldier -> matchesUnit(soldier, unitId))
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

    /**
     * Tìm theo họ tên hoặc mã quân nhân.
     */
    private boolean matchesKeyword(Soldier soldier, String keyword) {

        if (!StringUtils.hasText(keyword)) {
            return true;
        }

        String normalizedKeyword = keyword.trim().toLowerCase();

        return contains(soldier.getFullName(), normalizedKeyword)
                || contains(soldier.getServiceNumber(), normalizedKeyword);
    }

    /**
     * Lọc cấp bậc hoặc chức vụ.
     */
    private boolean matchesText(String value, String filter) {

        if (!StringUtils.hasText(filter)) {
            return true;
        }

        return contains(value, filter.trim().toLowerCase());
    }

    private boolean contains(String value, String keyword) {

        return value != null
                && value.toLowerCase().contains(keyword);
    }

    /**
     * Nếu unitId là đơn vị trực tiếp của quân nhân
     * hoặc bất kỳ đơn vị cấp trên nào thì đều khớp.
     */
    private boolean matchesUnit(Soldier soldier, UUID unitId) {

        if (unitId == null) {
            return true;
        }

        OrganizationUnit unit = soldier.getUnit();

        while (unit != null) {

            if (unitId.equals(unit.getId())) {
                return true;
            }

            unit = unit.getParentUnit();
        }

        return false;
    }

    /**
     * Tạo đường dẫn đơn vị từ cấp trực tiếp
     * lên đến cấp cao nhất.
     *
     * Ví dụ:
     * Tiểu đội 1 → Trung đội 1 → Đại đội 1
     * → Tiểu đoàn 8 → Trung đoàn 95
     */
    private String buildUnitPath(OrganizationUnit unit) {

        List<String> unitNames = new ArrayList<>();

        OrganizationUnit currentUnit = unit;

        while (currentUnit != null) {

            unitNames.add(currentUnit.getUnitName());

            currentUnit = currentUnit.getParentUnit();
        }

        return String.join(" → ", unitNames);
    }

    private AvailableSoldierResponse toAvailableSoldierResponse(
            Soldier soldier
    ) {

        OrganizationUnit unit = soldier.getUnit();

        return new AvailableSoldierResponse(
                soldier.getId(),
                soldier.getServiceNumber(),
                soldier.getFullName(),
                soldier.getRankName(),
                soldier.getPositionTitle(),
                unit.getId(),
                unit.getUnitName(),
                buildUnitPath(unit)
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
