
package com.visitor.management.organization.service;

import com.visitor.management.organization.dto.OrganizationUnitTreeResponse;
import com.visitor.management.organization.entity.OrganizationUnit;
import com.visitor.management.organization.repository.OrganizationUnitRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class OrganizationUnitQueryService {

    private static final String ACTIVE = "ACTIVE";

    private final OrganizationUnitRepository organizationUnitRepository;

    /**
     * Lấy toàn bộ đơn vị ACTIVE theo cấu trúc cây cha - con.
     */
    public List<OrganizationUnitTreeResponse> getOrganizationUnitTree() {

        List<OrganizationUnit> units =
                organizationUnitRepository.findByStatusOrderByUnitNameAsc(ACTIVE);

        Map<UUID, List<OrganizationUnit>> childrenMap = new HashMap<>();
        Set<UUID> activeUnitIds = new HashSet<>();

        for (OrganizationUnit unit : units) {
            activeUnitIds.add(unit.getId());
        }

        for (OrganizationUnit unit : units) {

            UUID parentId = unit.getParentUnit() != null
                    ? unit.getParentUnit().getId()
                    : null;

            childrenMap.computeIfAbsent(
                    parentId,
                    key -> new ArrayList<>()
            ).add(unit);
        }

        List<OrganizationUnitTreeResponse> result = new ArrayList<>();

        for (OrganizationUnit unit : units) {

            UUID parentId = unit.getParentUnit() != null
                    ? unit.getParentUnit().getId()
                    : null;

            // Đơn vị gốc hoặc đơn vị có cấp trên không còn ACTIVE.
            if (parentId == null || !activeUnitIds.contains(parentId)) {

                result.add(
                        buildTreeNode(
                                unit,
                                childrenMap,
                                new HashSet<>()
                        )
                );
            }
        }

        return result;
    }

    /**
     * Chuyển một đơn vị thành DTO và đệ quy lấy các đơn vị cấp dưới.
     */
    private OrganizationUnitTreeResponse buildTreeNode(
            OrganizationUnit unit,
            Map<UUID, List<OrganizationUnit>> childrenMap,
            Set<UUID> visited
    ) {

        // Tránh đệ quy vô hạn nếu dữ liệu đơn vị bị tạo chu trình.
        if (!visited.add(unit.getId())) {
            return new OrganizationUnitTreeResponse(
                    unit.getId(),
                    unit.getUnitCode(),
                    unit.getUnitName(),
                    unit.getUnitType(),
                    List.of()
            );
        }

        List<OrganizationUnitTreeResponse> children = new ArrayList<>();

        for (OrganizationUnit child :
                childrenMap.getOrDefault(unit.getId(), List.of())) {

            children.add(
                    buildTreeNode(
                            child,
                            childrenMap,
                            new HashSet<>(visited)
                    )
            );
        }

        return new OrganizationUnitTreeResponse(
                unit.getId(),
                unit.getUnitCode(),
                unit.getUnitName(),
                unit.getUnitType(),
                children
        );
    }
}
