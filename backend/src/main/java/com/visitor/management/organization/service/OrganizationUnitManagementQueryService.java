package com.visitor.management.organization.service;

import com.visitor.management.organization.dto.OrganizationUnitManagementTreeResponse;
import com.visitor.management.organization.entity.OrganizationUnit;
import com.visitor.management.organization.repository.OrganizationUnitRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class OrganizationUnitManagementQueryService {

    private final OrganizationUnitRepository organizationUnitRepository;

    /**
     * Lấy toàn bộ đơn vị, bao gồm ACTIVE và INACTIVE,
     * sau đó dựng thành cây phân cấp.
     */
    public List<OrganizationUnitManagementTreeResponse> getManagementTree() {

        List<OrganizationUnit> units = organizationUnitRepository.findAll();

        units.sort(
                Comparator.comparing(
                        OrganizationUnit::getUnitName,
                        String.CASE_INSENSITIVE_ORDER
                )
        );

        Map<UUID, OrganizationUnit> unitMap = new HashMap<>();

        Map<UUID, List<OrganizationUnit>> childrenMap = new HashMap<>();

        for (OrganizationUnit unit : units) {
            unitMap.put(unit.getId(), unit);
        }

        List<OrganizationUnit> roots = new ArrayList<>();

        for (OrganizationUnit unit : units) {

            UUID parentId = unit.getParentUnit() != null
                    ? unit.getParentUnit().getId()
                    : null;

            if (parentId == null || !unitMap.containsKey(parentId)) {
                roots.add(unit);
            } else {
                childrenMap
                        .computeIfAbsent(parentId, key -> new ArrayList<>())
                        .add(unit);
            }
        }

        Set<UUID> visited = new HashSet<>();

        List<OrganizationUnitManagementTreeResponse> result =
                new ArrayList<>();

        // Dựng cây từ các đơn vị gốc.
        for (OrganizationUnit root : roots) {

            OrganizationUnitManagementTreeResponse node =
                    buildTree(root, childrenMap, visited);

            if (node != null) {
                result.add(node);
            }
        }

        // Bảo vệ dữ liệu nếu tồn tại đơn vị không có gốc
        // hoặc dữ liệu phân cấp bị lỗi chu trình.
        for (OrganizationUnit unit : units) {

            if (!visited.contains(unit.getId())) {

                OrganizationUnitManagementTreeResponse node =
                        buildTree(unit, childrenMap, visited);

                if (node != null) {
                    result.add(node);
                }
            }
        }

        return result;
    }

    /**
     * Đệ quy dựng từng nhánh của cây tổ chức.
     */
    private OrganizationUnitManagementTreeResponse buildTree(
            OrganizationUnit unit,
            Map<UUID, List<OrganizationUnit>> childrenMap,
            Set<UUID> visited
    ) {

        if (unit == null || visited.contains(unit.getId())) {
            return null;
        }

        visited.add(unit.getId());

        UUID parentUnitId = unit.getParentUnit() != null
                ? unit.getParentUnit().getId()
                : null;

        List<OrganizationUnitManagementTreeResponse> children =
                new ArrayList<>();

        List<OrganizationUnit> childUnits =
                childrenMap.getOrDefault(unit.getId(), List.of());

        for (OrganizationUnit child : childUnits) {

            OrganizationUnitManagementTreeResponse childNode =
                    buildTree(child, childrenMap, visited);

            if (childNode != null) {
                children.add(childNode);
            }
        }

        return new OrganizationUnitManagementTreeResponse(
                unit.getId(),
                parentUnitId,
                unit.getUnitCode(),
                unit.getUnitName(),
                unit.getUnitType(),
                unit.getDescription(),
                unit.getStatus(),
                children
        );
    }
}