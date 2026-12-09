
package com.visitor.management.soldier.service;

import com.visitor.management.organization.entity.OrganizationUnit;
import com.visitor.management.organization.repository.OrganizationUnitRepository;

import com.visitor.management.soldier.dto.AvailableSoldierPageResponse;
import com.visitor.management.soldier.dto.AvailableSoldierResponse;
import com.visitor.management.soldier.entity.Soldier;
import com.visitor.management.soldier.repository.SoldierRepository;

import com.visitor.management.user.entity.User;

import com.visitor.management.visitor.dto.RelatedVisitorResponse;
import com.visitor.management.visitor.entity.Visitor;
import com.visitor.management.visitor.entity.VisitorSoldierRelationship;
import com.visitor.management.visitor.repository.VisitorSoldierRelationshipRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import com.visitor.management.soldier.dto.SoldierManagementUnitResponse;
import java.util.Comparator;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class SoldierQueryService {

        private static final String ACTIVE = "ACTIVE";
        private static final String UNIT_REGIMENT = "REGIMENT";

        private static final int MAX_PAGE_SIZE = 100;

        private final SoldierRepository soldierRepository;

        private final VisitorSoldierRelationshipRepository relationshipRepository;

        private final OrganizationUnitRepository organizationUnitRepository;

        /**
         * Tìm kiếm quân nhân ACTIVE thuộc Trung đoàn 95.
         *
         * Không bắt buộc thân nhân phải có quan hệ
         * khai báo trước với quân nhân.
         */
        public AvailableSoldierPageResponse getAvailableSoldiers(
                        User currentUser,
                        String keyword,
                        String rankName,
                        String positionTitle,
                        UUID unitId,
                        int page,
                        int size) {

                if (page < 0) {
                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "Số trang không hợp lệ.");
                }

                if (size < 1 || size > MAX_PAGE_SIZE) {
                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "Kích thước trang phải từ 1 đến 100.");
                }

                // Lấy toàn bộ ID đơn vị thuộc Trung đoàn 95.
                Set<UUID> regimentUnitIds = getRegiment95UnitIds();

                // Nếu người dùng chọn một đơn vị cụ thể,
                // chỉ lấy đơn vị đó và các đơn vị cấp dưới.
                Set<UUID> selectedUnitIds = null;

                if (unitId != null) {
                        selectedUnitIds = getUnitAndDescendantIds(unitId);
                }

                Specification<Soldier> specification = buildAvailableSoldierSpecification(
                                keyword,
                                rankName,
                                positionTitle,
                                regimentUnitIds,
                                selectedUnitIds);

                Pageable pageable = PageRequest.of(
                                page,
                                size,
                                Sort.by(
                                                Sort.Order.asc("fullName"),
                                                Sort.Order.asc("serviceNumber")));

                Page<Soldier> result = soldierRepository.findAll(
                                specification,
                                pageable);

                Page<AvailableSoldierResponse> responsePage = result.map(this::toAvailableSoldierResponse);

                return new AvailableSoldierPageResponse(
                                responsePage.getContent(),
                                responsePage.getTotalElements(),
                                responsePage.getTotalPages(),
                                responsePage.getNumber(),
                                responsePage.getSize());
        }

        /**
         * Tạo điều kiện tìm kiếm quân nhân.
         */

        /**
         * Tìm kiếm và phân trang quân nhân dành cho nhân viên quản lý.
         *
         * Khác với danh sách đăng ký thăm, chức năng này mặc định
         * hiển thị tất cả trạng thái quân nhân.
         *
         * Chỉ quản lý quân nhân thuộc Trung đoàn 95.
         */
        public AvailableSoldierPageResponse getManagedSoldiers(
                        String keyword,
                        String rankName,
                        String positionTitle,
                        UUID unitId,
                        String status,
                        int page,
                        int size) {

                if (page < 0) {
                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "Số trang không hợp lệ.");
                }

                if (size < 1 || size > MAX_PAGE_SIZE) {
                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "Kích thước trang phải từ 1 đến 100.");
                }

                Set<UUID> regimentUnitIds = getRegiment95UnitIds();

                Set<UUID> selectedUnitIds = null;

                if (unitId != null) {
                        selectedUnitIds = getUnitAndDescendantIds(unitId);
                }

                final Set<UUID> finalSelectedUnitIds = selectedUnitIds;

                Specification<Soldier> specification = (root, query, criteriaBuilder) -> {

                        List<jakarta.persistence.criteria.Predicate> predicates = new ArrayList<>();

                        // Chỉ lấy quân nhân thuộc Trung đoàn 95.
                        if (regimentUnitIds.isEmpty()) {
                                predicates.add(criteriaBuilder.disjunction());
                        } else {
                                predicates.add(
                                                root.get("unit").get("id").in(regimentUnitIds));
                        }

                        // Tìm theo họ tên hoặc số hiệu quân nhân.
                        if (hasText(keyword)) {
                                String pattern = toLikePattern(keyword);

                                predicates.add(
                                                criteriaBuilder.or(
                                                                criteriaBuilder.like(
                                                                                criteriaBuilder.lower(
                                                                                                root.get("fullName")),
                                                                                pattern),
                                                                criteriaBuilder.like(
                                                                                criteriaBuilder.lower(
                                                                                                root.get("serviceNumber")),
                                                                                pattern)));
                        }

                        // Lọc cấp bậc.
                        if (hasText(rankName)) {
                                predicates.add(
                                                criteriaBuilder.like(
                                                                criteriaBuilder.lower(
                                                                                root.get("rankName")),
                                                                toLikePattern(rankName)));
                        }

                        // Lọc chức vụ.
                        if (hasText(positionTitle)) {
                                predicates.add(
                                                criteriaBuilder.like(
                                                                criteriaBuilder.lower(
                                                                                root.get("positionTitle")),
                                                                toLikePattern(positionTitle)));
                        }

                        // Lọc đơn vị và các đơn vị trực thuộc.
                        if (finalSelectedUnitIds != null) {
                                if (finalSelectedUnitIds.isEmpty()) {
                                        predicates.add(criteriaBuilder.disjunction());
                                } else {
                                        predicates.add(
                                                        root.get("unit").get("id")
                                                                        .in(finalSelectedUnitIds));
                                }
                        }

                        // Lọc trạng thái nếu người dùng yêu cầu.
                        if (hasText(status)) {
                                predicates.add(
                                                criteriaBuilder.equal(
                                                                criteriaBuilder.upper(root.get("status")),
                                                                status.trim().toUpperCase(Locale.ROOT)));
                        }

                        return criteriaBuilder.and(
                                        predicates.toArray(
                                                        new jakarta.persistence.criteria.Predicate[0]));
                };

                Pageable pageable = PageRequest.of(
                                page,
                                size,
                                Sort.by(
                                                Sort.Order.asc("fullName"),
                                                Sort.Order.asc("serviceNumber")));

                Page<Soldier> result = soldierRepository.findAll(
                                specification,
                                pageable);

                Page<AvailableSoldierResponse> responsePage = result.map(this::toAvailableSoldierResponse);

                return new AvailableSoldierPageResponse(
                                responsePage.getContent(),
                                responsePage.getTotalElements(),
                                responsePage.getTotalPages(),
                                responsePage.getNumber(),
                                responsePage.getSize());
        }

        private Specification<Soldier> buildAvailableSoldierSpecification(
                        String keyword,
                        String rankName,
                        String positionTitle,
                        Set<UUID> regimentUnitIds,
                        Set<UUID> selectedUnitIds) {

                return (root, query, criteriaBuilder) -> {

                        List<jakarta.persistence.criteria.Predicate> predicates = new ArrayList<>();

                        // Chỉ lấy quân nhân ACTIVE.
                        predicates.add(
                                        criteriaBuilder.equal(
                                                        root.get("status"),
                                                        ACTIVE));

                        // Chỉ lấy quân nhân thuộc Trung đoàn 95.
                        if (regimentUnitIds.isEmpty()) {

                                predicates.add(criteriaBuilder.disjunction());

                        } else {

                                predicates.add(
                                                root.get("unit").get("id").in(regimentUnitIds));
                        }

                        // Tìm theo họ tên hoặc mã quân nhân.
                        if (hasText(keyword)) {

                                String pattern = toLikePattern(keyword);

                                predicates.add(
                                                criteriaBuilder.or(
                                                                criteriaBuilder.like(
                                                                                criteriaBuilder.lower(
                                                                                                root.get("fullName")),
                                                                                pattern),
                                                                criteriaBuilder.like(
                                                                                criteriaBuilder.lower(
                                                                                                root.get("serviceNumber")),
                                                                                pattern)));
                        }

                        // Lọc cấp bậc.
                        if (hasText(rankName)) {

                                predicates.add(
                                                criteriaBuilder.like(
                                                                criteriaBuilder.lower(
                                                                                root.get("rankName")),
                                                                toLikePattern(rankName)));
                        }

                        // Lọc chức vụ.
                        if (hasText(positionTitle)) {

                                predicates.add(
                                                criteriaBuilder.like(
                                                                criteriaBuilder.lower(
                                                                                root.get("positionTitle")),
                                                                toLikePattern(positionTitle)));
                        }

                        // Lọc đơn vị được chọn và các đơn vị cấp dưới.
                        if (selectedUnitIds != null) {

                                if (selectedUnitIds.isEmpty()) {

                                        predicates.add(criteriaBuilder.disjunction());

                                } else {

                                        predicates.add(
                                                        root.get("unit").get("id").in(selectedUnitIds));
                                }
                        }

                        return criteriaBuilder.and(
                                        predicates.toArray(
                                                        new jakarta.persistence.criteria.Predicate[0]));
                };
        }

        /**
         * Tìm Trung đoàn 95 và toàn bộ đơn vị trực thuộc.
         */
        private Set<UUID> getRegiment95UnitIds() {

                List<OrganizationUnit> regimentUnits = organizationUnitRepository.findAll()
                                .stream()
                                .filter(unit -> UNIT_REGIMENT.equalsIgnoreCase(
                                                unit.getUnitType()))
                                .filter(unit -> unit.getUnitName() != null
                                                && unit.getUnitName()
                                                                .toLowerCase(Locale.ROOT)
                                                                .contains("95"))
                                .toList();

                if (regimentUnits.isEmpty()) {

                        throw new IllegalStateException(
                                        "Không tìm thấy đơn vị Trung đoàn 95. "
                                                        + "Vui lòng kiểm tra dữ liệu tổ chức.");
                }

                if (regimentUnits.size() > 1) {

                        throw new IllegalStateException(
                                        "Tìm thấy nhiều đơn vị Trung đoàn 95. "
                                                        + "Vui lòng kiểm tra dữ liệu tổ chức.");
                }

                return getUnitAndDescendantIds(
                                regimentUnits.get(0).getId());
        }

        /**
         * Lấy ID đơn vị được chọn và tất cả đơn vị cấp dưới.
         */
        private Set<UUID> getUnitAndDescendantIds(UUID selectedUnitId) {

                List<OrganizationUnit> allUnits = organizationUnitRepository.findAll();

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
         * Tạo đường dẫn đơn vị từ cấp cao nhất xuống đơn vị trực tiếp.
         */
        private String buildUnitPath(OrganizationUnit unit) {
                List<String> unitNames = new ArrayList<>();

                OrganizationUnit currentUnit = unit;

                while (currentUnit != null) {
                        unitNames.add(toShortUnitName(currentUnit.getUnitName()));
                        currentUnit = currentUnit.getParentUnit();
                }

                java.util.Collections.reverse(unitNames);

                return String.join(" / ", unitNames);
        }

        private String toShortUnitName(String unitName) {
                if (unitName == null || unitName.isBlank()) {
                        return "Chưa xác định";
                }

                String name = unitName.trim();

                // Khẩu đội: Khẩu đội 1 -> KĐ 1
                if (name.startsWith("Khẩu đội")) {
                        return "kđ " + name.substring("Khẩu đội".length()).trim();
                }

                // Tiểu đội: Tiểu đội 1 -> A1
                if (name.startsWith("Tiểu đội")) {
                        return "a" + name.substring("Tiểu đội".length()).trim();
                }

                // Trung đội: Trung đội 1 -> B1
                if (name.startsWith("Trung đội")) {
                        return "b" + name.substring("Trung đội".length()).trim();
                }

                // Đại đội: Đại đội Cối 100 (C14) -> C14
                if (name.startsWith("Đại đội")) {
                        int openBracket = name.lastIndexOf("(");
                        int closeBracket = name.lastIndexOf(")");

                        if (openBracket >= 0 && closeBracket > openBracket) {
                                return name.substring(openBracket + 1, closeBracket)
                                                .trim()
                                                .toLowerCase(Locale.ROOT);
                        }

                        String number = name.substring("Đại đội".length()).trim();
                        return "c" + number;
                }

                // Tiểu đoàn: Tiểu đoàn 8 -> D8
                if (name.startsWith("Tiểu đoàn")) {
                        return "d" + name.substring("Tiểu đoàn".length()).trim();
                }

                // Trung đoàn: Trung đoàn 95 -> E95
                if (name.startsWith("Trung đoàn")) {
                        return "e" + name.substring("Trung đoàn".length()).trim();
                }

                return name;
        }

        /**
         * Chuyển quân nhân sang DTO trả về frontend.
         */
        private AvailableSoldierResponse toAvailableSoldierResponse(
                        Soldier soldier) {

                OrganizationUnit unit = soldier.getUnit();

                return new AvailableSoldierResponse(
                                soldier.getId(),
                                soldier.getServiceNumber(),
                                soldier.getFullName(),
                                soldier.getRankName(),
                                soldier.getPositionTitle(),
                                unit.getId(),
                                unit.getUnitName(),
                                buildUnitPath(unit));
        }

        /**
         * Lấy danh sách thân nhân có quan hệ ACTIVE với quân nhân.
         *
         * Không bắt buộc thân nhân đang đăng nhập phải có
         * quan hệ khai báo trước với quân nhân.
         */
        public List<RelatedVisitorResponse> getRelatedVisitors(
                        UUID soldierId,
                        User currentUser) {

                Soldier soldier = soldierRepository.findById(soldierId)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "Không tìm thấy quân nhân."));

                if (!ACTIVE.equalsIgnoreCase(soldier.getStatus())) {

                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "Quân nhân hiện không hoạt động.");
                }

                Set<UUID> regimentUnitIds = getRegiment95UnitIds();

                if (soldier.getUnit() == null
                                || !regimentUnitIds.contains(soldier.getUnit().getId())) {

                        throw new ResponseStatusException(
                                        HttpStatus.FORBIDDEN,
                                        "Quân nhân không thuộc Trung đoàn 95.");
                }

                List<VisitorSoldierRelationship> relationships = relationshipRepository
                                .findBySoldier_IdAndStatusAndVisitor_StatusOrderByVisitor_FullNameAsc(
                                                soldierId,
                                                ACTIVE,
                                                ACTIVE);

                return relationships.stream()
                                .map(this::toRelatedVisitorResponse)
                                .toList();
        }

        public List<SoldierManagementUnitResponse> getManagedUnits() {

                Set<UUID> regiment95UnitIds = getRegiment95UnitIds();

                return organizationUnitRepository.findAllById(regiment95UnitIds)
                                .stream()
                                .sorted(
                                                Comparator.comparing(
                                                                OrganizationUnit::getUnitName,
                                                                Comparator.nullsLast(String.CASE_INSENSITIVE_ORDER)))
                                .map(unit -> new SoldierManagementUnitResponse(
                                                unit.getId(),
                                                unit.getParentUnit() == null
                                                                ? null
                                                                : unit.getParentUnit().getId(),
                                                unit.getUnitCode(),
                                                unit.getUnitName(),
                                                unit.getUnitType(),
                                                unit.getStatus()))
                                .toList();
        }

        private RelatedVisitorResponse toRelatedVisitorResponse(
                        VisitorSoldierRelationship relationship) {

                Visitor visitor = relationship.getVisitor();

                return new RelatedVisitorResponse(
                                visitor.getId(),
                                visitor.getFullName(),
                                visitor.getPhone(),
                                relationship.getRelationshipType(),
                                relationship.getNote());
        }
}
