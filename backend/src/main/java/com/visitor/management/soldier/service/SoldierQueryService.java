
package com.visitor.management.soldier.service;

import com.visitor.management.organization.entity.OrganizationUnit;
import com.visitor.management.organization.repository.OrganizationUnitRepository;

import com.visitor.management.soldier.dto.AvailableSoldierPageResponse;
import com.visitor.management.soldier.dto.AvailableSoldierResponse;
import com.visitor.management.soldier.entity.Soldier;

import com.visitor.management.user.entity.User;

import com.visitor.management.visitor.dto.RelatedVisitorResponse;
import com.visitor.management.visitor.entity.Visitor;
import com.visitor.management.visitor.entity.VisitorSoldierRelationship;
import com.visitor.management.visitor.repository.VisitorRepository;
import com.visitor.management.visitor.repository.VisitorSoldierRelationshipRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class SoldierQueryService {

    private static final String ACTIVE = "ACTIVE";

    private static final int DEFAULT_PAGE_SIZE = 20;
    private static final int MAX_PAGE_SIZE = 100;

    private final VisitorRepository visitorRepository;

    private final VisitorSoldierRelationshipRepository relationshipRepository;

    private final OrganizationUnitRepository organizationUnitRepository;

    /**
     * Tìm kiếm và phân trang quân nhân mà thân nhân hiện tại
     * có thể đăng ký thăm.
     *
     * Các điều kiện lọc được thực hiện trực tiếp tại database.
     */
    public AvailableSoldierPageResponse getAvailableSoldiers(
            User currentUser,
            String keyword,
            String rankName,
            String positionTitle,
            UUID unitId,
            int page,
            int size
    ) {

        if (page < 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Số trang không hợp lệ."
            );
        }

        if (size < 1 || size > MAX_PAGE_SIZE) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Kích thước trang phải từ 1 đến 100."
            );
        }

        Visitor currentVisitor = getCurrentVisitor(currentUser);

        Set<UUID> unitIds = null;

        if (unitId != null) {
            unitIds = getUnitAndDescendantIds(unitId);
        }

        Specification<VisitorSoldierRelationship> specification =
                buildAvailableSoldierSpecification(
                        currentVisitor.getId(),
                        keyword,
                        rankName,
                        positionTitle,
                        unitIds
                );

        Pageable pageable = PageRequest.of(
                page,
                size,
                Sort.by(
                        Sort.Order.asc("soldier.fullName"),
                        Sort.Order.asc("soldier.serviceNumber")
                )
        );

        Page<VisitorSoldierRelationship> result =
                relationshipRepository.findAll(
                        specification,
                        pageable
                );

        Page<AvailableSoldierResponse> responsePage =
                result.map(relationship ->
                        toAvailableSoldierResponse(
                                relationship.getSoldier()
                        )
                );

        return new AvailableSoldierPageResponse(
                responsePage.getContent(),
                responsePage.getTotalElements(),
                responsePage.getTotalPages(),
                responsePage.getNumber(),
                responsePage.getSize()
        );
    }

    /**
     * Tạo điều kiện tìm kiếm động.
     */
    private Specification<VisitorSoldierRelationship>
    buildAvailableSoldierSpecification(
            UUID visitorId,
            String keyword,
            String rankName,
            String positionTitle,
            Set<UUID> unitIds
    ) {

        return (root, query, criteriaBuilder) -> {

            Join<VisitorSoldierRelationship, Soldier> soldier =
                    root.join("soldier", JoinType.INNER);

            List<jakarta.persistence.criteria.Predicate> predicates =
                    new ArrayList<>();

            // Chỉ lấy quan hệ ACTIVE của thân nhân hiện tại.
            predicates.add(
                    criteriaBuilder.equal(
                            root.get("visitor").get("id"),
                            visitorId
                    )
            );

            predicates.add(
                    criteriaBuilder.equal(
                            root.get("status"),
                            ACTIVE
                    )
            );

            // Chỉ lấy quân nhân ACTIVE.
            predicates.add(
                    criteriaBuilder.equal(
                            soldier.get("status"),
                            ACTIVE
                    )
            );

            // Tìm theo họ tên hoặc mã quân nhân.
            if (hasText(keyword)) {

                String pattern = toLikePattern(keyword);

                predicates.add(
                        criteriaBuilder.or(
                                criteriaBuilder.like(
                                        criteriaBuilder.lower(
                                                soldier.get("fullName")
                                        ),
                                        pattern
                                ),
                                criteriaBuilder.like(
                                        criteriaBuilder.lower(
                                                soldier.get("serviceNumber")
                                        ),
                                        pattern
                                )
                        )
                );
            }

            // Lọc cấp bậc.
            if (hasText(rankName)) {

                predicates.add(
                        criteriaBuilder.like(
                                criteriaBuilder.lower(
                                        soldier.get("rankName")
                                ),
                                toLikePattern(rankName)
                        )
                );
            }

            // Lọc chức vụ.
            if (hasText(positionTitle)) {

                predicates.add(
                        criteriaBuilder.like(
                                criteriaBuilder.lower(
                                        soldier.get("positionTitle")
                                ),
                                toLikePattern(positionTitle)
                        )
                );
            }

            // Lọc đơn vị được chọn và toàn bộ đơn vị cấp dưới.
            if (unitIds != null) {

                if (unitIds.isEmpty()) {

                    predicates.add(
                            criteriaBuilder.disjunction()
                    );

                } else {

                    predicates.add(
                            soldier.get("unit").get("id").in(unitIds)
                    );
                }
            }

            return criteriaBuilder.and(
                    predicates.toArray(
                            new jakarta.persistence.criteria.Predicate[0]
                    )
            );
        };
    }

    /**
     * Lấy ID đơn vị được chọn và tất cả đơn vị cấp dưới.
     *
     * Duyệt theo quan hệ parentUnit hiện có.
     */
    private Set<UUID> getUnitAndDescendantIds(UUID selectedUnitId) {

        List<OrganizationUnit> allUnits =
                organizationUnitRepository.findAll();

        Set<UUID> result = new HashSet<>();

        for (OrganizationUnit unit : allUnits) {

            OrganizationUnit current = unit;

            while (current != null) {

                if (selectedUnitId.equals(current.getId())) {

                    result.add(unit.getId());

                    break;
                }

                current = current.getParentUnit();
            }
        }

        return result;
    }

    /**
     * Kiểm tra chuỗi có nội dung.
     */
    private boolean hasText(String value) {

        return value != null && !value.trim().isEmpty();
    }

    /**
     * Chuẩn hóa từ khóa tìm kiếm.
     */
    private String toLikePattern(String value) {

        return "%" + value.trim().toLowerCase(Locale.ROOT) + "%";
    }

    /**
     * Lấy hồ sơ thân nhân từ tài khoản đăng nhập.
     */
    private Visitor getCurrentVisitor(User currentUser) {

        return visitorRepository.findByUserId(currentUser.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy hồ sơ thân nhân của tài khoản."
                ));
    }

    /**
     * Tạo đường dẫn đơn vị từ cấp trực tiếp lên cấp cao nhất.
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

    /**
     * Lấy danh sách thân nhân ACTIVE có quan hệ ACTIVE
     * với quân nhân được chọn.
     *
     * Giữ nguyên kiểm tra quyền truy cập hiện tại.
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
