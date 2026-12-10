
package com.visitor.management.organization.service;

import com.visitor.management.organization.dto.CreateOrganizationUnitRequest;
import com.visitor.management.organization.dto.UpdateOrganizationUnitRequest;
import com.visitor.management.organization.entity.OrganizationUnit;
import com.visitor.management.organization.repository.OrganizationUnitRepository;
import com.visitor.management.organization.repository.UserOrganizationUnitRepository;
import com.visitor.management.soldier.repository.SoldierRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.HashSet;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class OrganizationUnitManagementService {

    private static final String ACTIVE = "ACTIVE";
    private static final String INACTIVE = "INACTIVE";

    private final OrganizationUnitRepository organizationUnitRepository;
    private final SoldierRepository soldierRepository;
    private final UserOrganizationUnitRepository assignmentRepository;

    /**
     * Tạo đơn vị mới.
     */
    public OrganizationUnit createOrganizationUnit(
            CreateOrganizationUnitRequest request) {

        String unitCode = normalizeCode(request.getUnitCode());
        String unitName = normalizeName(request.getUnitName());
        String unitType = normalizeType(request.getUnitType());

        OrganizationUnit parent = resolveParent(request.getParentUnitId());

        validateUnitType(unitType, parent, false);
        validateDuplicateCode(unitCode, parent, null);

        OrganizationUnit unit = new OrganizationUnit();

        unit.setId(UUID.randomUUID());
        unit.setParentUnit(parent);
        unit.setUnitCode(unitCode);
        unit.setUnitName(unitName);
        unit.setUnitType(unitType);
        unit.setDescription(normalizeDescription(request.getDescription()));
        unit.setStatus(ACTIVE);

        return organizationUnitRepository.save(unit);
    }

    /**
     * Cập nhật thông tin hoặc chuyển vị trí đơn vị.
     */
    public OrganizationUnit updateOrganizationUnit(
            UUID id,
            UpdateOrganizationUnitRequest request) {

        OrganizationUnit unit = findUnit(id);

        String unitCode = normalizeCode(request.getUnitCode());
        String unitName = normalizeName(request.getUnitName());
        String unitType = normalizeType(request.getUnitType());

        OrganizationUnit parent = resolveParent(request.getParentUnitId());

        validateNoCycle(unit, parent);

        validateUnitType(
                unitType,
                parent,
                "UNIT".equals(unit.getUnitType()));

        validateExistingChildren(unit, unitType);
        validateDuplicateCode(unitCode, parent, id);

        unit.setParentUnit(parent);
        unit.setUnitCode(unitCode);
        unit.setUnitName(unitName);
        unit.setUnitType(unitType);
        unit.setDescription(normalizeDescription(request.getDescription()));

        return organizationUnitRepository.save(unit);
    }

    /**
     * Ngừng hoạt động đơn vị.
     */
    public OrganizationUnit deactivateOrganizationUnit(UUID id) {

        OrganizationUnit unit = findUnit(id);

        if (INACTIVE.equals(unit.getStatus())) {
            return unit;
        }

        // Không cho ngừng hoạt động nếu còn đơn vị ACTIVE ở bất kỳ cấp con nào.
        if (hasActiveDescendant(unit, new HashSet<>())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Không thể ngừng hoạt động vì vẫn còn đơn vị cấp dưới đang hoạt động");
        }

        // Không cho ngừng hoạt động nếu còn quân nhân thuộc đơn vị.
        if (soldierRepository.existsSoldierAssignedToUnit(id)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Không thể ngừng hoạt động vì vẫn còn quân nhân thuộc đơn vị");
        }

        // Không cho ngừng hoạt động nếu còn phân công cán bộ ACTIVE.
        if (assignmentRepository.existsByOrganizationUnit_IdAndStatus(id, ACTIVE)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Không thể ngừng hoạt động vì vẫn còn cán bộ được phân công vào đơn vị");
        }

        unit.setStatus(INACTIVE);

        return organizationUnitRepository.save(unit);
    }

    /**
     * Kích hoạt lại đơn vị.
     */
    public OrganizationUnit activateOrganizationUnit(UUID id) {

        OrganizationUnit unit = findUnit(id);

        if (ACTIVE.equals(unit.getStatus())) {
            return unit;
        }

        // Toàn bộ cấp trên phải đang ACTIVE.
        OrganizationUnit parent = unit.getParentUnit();

        Set<UUID> visited = new HashSet<>();

        while (parent != null) {

            if (!visited.add(parent.getId())) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Phát hiện chu trình trong cấu trúc đơn vị");
            }

            if (!ACTIVE.equals(parent.getStatus())) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Không thể kích hoạt vì đơn vị cấp trên chưa hoạt động");
            }

            parent = parent.getParentUnit();
        }

        unit.setStatus(ACTIVE);

        return organizationUnitRepository.save(unit);
    }

    /**
     * Xóa vật lý đơn vị.
     */
    public void deleteOrganizationUnit(UUID id) {

        OrganizationUnit unit = findUnit(id);

        // Không cho xóa nếu còn bất kỳ đơn vị cấp dưới nào.
        if (!unit.getChildUnits().isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Không thể xóa vì đơn vị vẫn còn đơn vị cấp dưới");
        }

        // Không cho xóa nếu còn quân nhân thuộc đơn vị.
        if (soldierRepository.existsSoldierAssignedToUnit(id)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Không thể xóa vì vẫn còn quân nhân thuộc đơn vị");
        }

        // Không cho xóa nếu còn cán bộ được phân công.
        if (assignmentRepository.findByOrganizationUnit_IdAndStatus(id, ACTIVE)
                .size() > 0) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Không thể xóa vì vẫn còn cán bộ được phân công vào đơn vị");
        }

        organizationUnitRepository.delete(unit);
    }

    private OrganizationUnit findUnit(UUID id) {
        return organizationUnitRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy đơn vị"));
    }

    private OrganizationUnit resolveParent(UUID parentUnitId) {

        if (parentUnitId == null) {
            return null;
        }

        OrganizationUnit parent = findUnit(parentUnitId);

        if (!ACTIVE.equals(parent.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Đơn vị cấp trên phải đang hoạt động");
        }

        return parent;
    }

    private void validateUnitType(
            String unitType,
            OrganizationUnit parent,
            boolean allowLegacyUnit) {

        if ("UNIT".equals(unitType)) {
            if (allowLegacyUnit && parent == null) {
                return;
            }

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Không được tạo mới hoặc chuyển đơn vị sang loại UNIT");
        }

        if (parent == null) {
            if (!"REGIMENT".equals(unitType)) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Đơn vị gốc phải có loại REGIMENT");
            }

            return;
        }

        if (!isAllowedChildType(parent.getUnitType(), unitType)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Loại đơn vị không phù hợp với cấp đơn vị cha");
        }
    }

    /**
     * Kiểm tra loại đơn vị con có phù hợp với loại đơn vị cha hay không.
     *
     * REGIMENT  -> BATTALION, COMPANY
     * BATTALION -> COMPANY, PLATOON
     * COMPANY   -> PLATOON, SQUAD
     * PLATOON   -> SQUAD, GUN_CREW
     * SQUAD     -> Không có cấp con
     * GUN_CREW  -> Không có cấp con
     */
    private boolean isAllowedChildType(String parentType, String childType) {

        return switch (parentType) {

            case "REGIMENT" ->
                    "BATTALION".equals(childType)
                            || "COMPANY".equals(childType);

            case "BATTALION" ->
                    "COMPANY".equals(childType)
                            || "PLATOON".equals(childType);

            case "COMPANY" ->
                    "PLATOON".equals(childType)
                            || "SQUAD".equals(childType);

            case "PLATOON" ->
                    "SQUAD".equals(childType)
                            || "GUN_CREW".equals(childType);

            default -> false;
        };
    }

    /**
     * Kiểm tra các đơn vị con hiện tại khi thay đổi loại đơn vị cha.
     */
    private void validateExistingChildren(
            OrganizationUnit unit,
            String newType) {

        for (OrganizationUnit child : unit.getChildUnits()) {

            if (!isAllowedChildType(newType, child.getUnitType())) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Không thể đổi loại đơn vị vì không tương thích với đơn vị cấp dưới: "
                                + child.getUnitName());
            }
        }
    }

    /**
     * Không cho phép chuyển đơn vị vào chính nó hoặc đơn vị cấp dưới.
     */
    private void validateNoCycle(
            OrganizationUnit unit,
            OrganizationUnit newParent) {

        OrganizationUnit current = newParent;
        Set<UUID> visited = new HashSet<>();

        while (current != null) {

            if (current.getId().equals(unit.getId())) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Không thể chuyển đơn vị vào chính nó hoặc đơn vị cấp dưới");
            }

            if (!visited.add(current.getId())) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Phát hiện chu trình trong cấu trúc đơn vị");
            }

            current = current.getParentUnit();
        }
    }

    /**
     * Kiểm tra mã đơn vị không bị trùng trong cùng đơn vị cấp trên.
     */
    private void validateDuplicateCode(
            String unitCode,
            OrganizationUnit parent,
            UUID excludedId) {

        boolean duplicated;

        if (parent == null) {

            duplicated = excludedId == null
                    ? organizationUnitRepository
                            .existsByUnitCodeIgnoreCaseAndParentUnitIsNull(unitCode)
                    : organizationUnitRepository
                            .existsByUnitCodeIgnoreCaseAndParentUnitIsNullAndIdNot(
                                    unitCode,
                                    excludedId);

        } else {

            duplicated = excludedId == null
                    ? organizationUnitRepository
                            .existsByParentUnit_IdAndUnitCodeIgnoreCase(
                                    parent.getId(),
                                    unitCode)
                    : organizationUnitRepository
                            .existsByParentUnit_IdAndUnitCodeIgnoreCaseAndIdNot(
                                    parent.getId(),
                                    unitCode,
                                    excludedId);
        }

        if (duplicated) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Mã viết tắt / ký hiệu đơn vị đã tồn tại trong cùng đơn vị cấp trên");
        }
    }

    /**
     * Kiểm tra đơn vị có đơn vị cấp dưới đang hoạt động hay không.
     */
    private boolean hasActiveDescendant(
            OrganizationUnit unit,
            Set<UUID> visited) {

        if (!visited.add(unit.getId())) {
            return false;
        }

        for (OrganizationUnit child : unit.getChildUnits()) {

            if (ACTIVE.equals(child.getStatus())) {
                return true;
            }

            if (hasActiveDescendant(child, visited)) {
                return true;
            }
        }

        return false;
    }

    private String normalizeCode(String value) {

        if (value == null || value.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Mã viết tắt / ký hiệu đơn vị không được để trống");
        }

        // Giữ nguyên cách viết mã do người quản trị nhập (ví dụ: e95, d7, c5).
        // Repository và unique index vẫn kiểm tra trùng mã không phân biệt hoa/thường.
        return value.trim();
    }

    private String normalizeName(String value) {

        if (value == null || value.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Tên đơn vị không được để trống");
        }

        return value.trim();
    }

    private String normalizeType(String value) {

        if (value == null || value.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Loại đơn vị không được để trống");
        }

        return value.trim();
    }

    private String normalizeDescription(String value) {

        if (value == null || value.isBlank()) {
            return null;
        }

        return value.trim();
    }
}
