
package com.visitor.management.soldier.service;

import com.visitor.management.organization.entity.OrganizationUnit;
import com.visitor.management.organization.repository.OrganizationUnitRepository;
import com.visitor.management.soldier.dto.AvailableSoldierResponse;
import com.visitor.management.soldier.dto.UpdateSoldierRequest;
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
public class SoldierUpdateService {

    private static final String ACTIVE = "ACTIVE";
    private static final String UNIT_REGIMENT = "REGIMENT";

    private final SoldierRepository soldierRepository;
    private final OrganizationUnitRepository organizationUnitRepository;

    /**
     * Cập nhật thông tin quân nhân.
     *
     * Chỉ cho phép chuyển quân nhân đến đơn vị ACTIVE
     * thuộc Trung đoàn 95.
     */
    @Transactional
    public AvailableSoldierResponse updateSoldier(
            UUID soldierId,
            UpdateSoldierRequest request) {

        Soldier soldier = soldierRepository.findById(soldierId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy quân nhân."));

        OrganizationUnit newUnit = organizationUnitRepository
                .findById(request.unitId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy đơn vị được chọn."));

        validateUnit(newUnit);

        soldier.setFullName(normalizeName(request.fullName()));
        soldier.setRankName(emptyToNull(request.rankName()));
        soldier.setPositionTitle(emptyToNull(request.positionTitle()));
        soldier.setJoinedAt(request.joinedAt());
        soldier.setUnit(newUnit);

        Soldier savedSoldier = soldierRepository.save(soldier);

        return toResponse(savedSoldier);
    }

    /**
     * Kiểm tra đơn vị được chọn và toàn bộ đơn vị cha:
     * - Phải đang ACTIVE.
     * - Phải nằm trong Trung đoàn 95.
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
                            "Chỉ được chuyển quân nhân đến đơn vị thuộc Trung đoàn 95.");
                }
            }

            current = current.getParentUnit();
        }
    }

    /**
     * Chuyển Entity sang DTO trả về frontend.
     */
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

    /**
     * Tạo đường dẫn đơn vị từ tiểu đội lên trung đoàn.
     */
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
