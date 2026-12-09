package com.visitor.management.soldier.service;

import com.visitor.management.organization.entity.OrganizationUnit;
import com.visitor.management.organization.repository.OrganizationUnitRepository;
import com.visitor.management.soldier.dto.AvailableSoldierResponse;
import com.visitor.management.soldier.dto.CreateSoldierRequest;
import com.visitor.management.soldier.entity.Soldier;
import com.visitor.management.soldier.repository.SoldierRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class SoldierCreateService {

    private static final String ACTIVE = "ACTIVE";
    private static final String UNIT_REGIMENT = "REGIMENT";

    private final SoldierRepository soldierRepository;
    private final OrganizationUnitRepository organizationUnitRepository;

    /**
     * Tạo quân nhân mới.
     */
    @Transactional
    public AvailableSoldierResponse createSoldier(
            CreateSoldierRequest request) {

        String fullName = normalizeName(request.fullName());

        OrganizationUnit unit = organizationUnitRepository
                .findById(request.unitId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy đơn vị được chọn."));

        validateUnit(unit);

        if (soldierRepository.existsDuplicateSoldier(
                fullName,
                unit.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Quân nhân có cùng họ tên đã tồn tại trong đơn vị này.");
        }

        Soldier soldier = new Soldier();

        soldier.setId(UUID.randomUUID());
        soldier.setFullName(fullName);
        soldier.setRankName(emptyToNull(request.rankName()));
        soldier.setPositionTitle(emptyToNull(request.positionTitle()));
        soldier.setJoinedAt(request.joinedAt());
        soldier.setUnit(unit);
        soldier.setServiceNumber(null);
        soldier.setStatus(ACTIVE);
        soldier.setUser(null);

        Soldier savedSoldier = soldierRepository.save(soldier);

        return toResponse(savedSoldier);
    }

    /**
     * Đơn vị và tất cả đơn vị cấp trên phải ACTIVE,
     * đồng thời phải thuộc Trung đoàn 95.
     */
    private void validateUnit(OrganizationUnit unit) {

        OrganizationUnit current = unit;

        while (current != null) {

            if (!ACTIVE.equalsIgnoreCase(current.getStatus())) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Đơn vị được chọn hoặc đơn vị cấp trên không hoạt động.");
            }

            if (current.getParentUnit() == null) {

                boolean isRegiment95 =
                        UNIT_REGIMENT.equalsIgnoreCase(current.getUnitType())
                        && current.getUnitName() != null
                        && current.getUnitName()
                                .toLowerCase(Locale.ROOT)
                                .contains("95");

                if (!isRegiment95) {
                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "Chỉ được thêm quân nhân thuộc Trung đoàn 95.");
                }
            }

            current = current.getParentUnit();
        }
    }

    private AvailableSoldierResponse toResponse(Soldier soldier) {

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

    private String buildUnitPath(OrganizationUnit unit) {

        List<String> names = new ArrayList<>();

        OrganizationUnit current = unit;

        while (current != null) {
            names.add(toShortUnitName(current.getUnitName()));
            current = current.getParentUnit();
        }

        Collections.reverse(names);

        return String.join(", ", names);
    }

    private String toShortUnitName(String unitName) {

        if (unitName == null || unitName.isBlank()) {
            return "Chưa xác định";
        }

        String name = unitName.trim();

        if (name.startsWith("Khẩu đội")) {
            return "kđ " + name.substring("Khẩu đội".length()).trim();
        }

        if (name.startsWith("Tiểu đội")) {
            return "a" + name.substring("Tiểu đội".length()).trim();
        }

        if (name.startsWith("Trung đội")) {
            return "b" + name.substring("Trung đội".length()).trim();
        }

        if (name.startsWith("Đại đội")) {

            int openBracket = name.lastIndexOf("(");
            int closeBracket = name.lastIndexOf(")");

            if (openBracket >= 0 && closeBracket > openBracket) {
                return name.substring(openBracket + 1, closeBracket)
                        .trim()
                        .toLowerCase(Locale.ROOT);
            }

            return "c" + name.substring("Đại đội".length()).trim();
        }

        if (name.startsWith("Tiểu đoàn")) {
            return "d" + name.substring("Tiểu đoàn".length()).trim();
        }

        if (name.startsWith("Trung đoàn")) {
            return "e" + name.substring("Trung đoàn".length()).trim();
        }

        return name;
    }

    private String normalizeName(String value) {
        return value.trim().replaceAll("\\s+", " ");
    }

    private String emptyToNull(String value) {
        return value == null || value.isBlank()
                ? null
                : value.trim();
    }
}