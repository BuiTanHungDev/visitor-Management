
package com.visitor.management.organization.service;

import com.visitor.management.organization.entity.OrganizationUnit;
import com.visitor.management.organization.entity.UserOrganizationUnit;
import com.visitor.management.organization.repository.OrganizationUnitRepository;
import com.visitor.management.organization.repository.UserOrganizationUnitRepository;
import com.visitor.management.user.entity.User;

import lombok.RequiredArgsConstructor;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Queue;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CoordinatorOrganizationScopeService {

    private static final String STATUS_ACTIVE = "ACTIVE";

    private final UserOrganizationUnitRepository userOrganizationUnitRepository;
    private final OrganizationUnitRepository organizationUnitRepository;

    /**
     * Lấy danh sách ID các đơn vị mà Coordinator được phép theo dõi.
     *
     * Phạm vi bao gồm:
     * - Các đơn vị được phân công trực tiếp.
     * - Toàn bộ đơn vị cấp dưới của các đơn vị đó.
     *
     * Không giới hạn loại đơn vị (BATTALION, COMPANY, PLATOON,
     * GUN_CREW hoặc các loại đơn vị khác).
     */
    public Set<UUID> getAccessibleOrganizationUnitIds(User currentUser) {

        if (currentUser == null || currentUser.getId() == null) {
            throw new AccessDeniedException(
                    "Không xác định được tài khoản Coordinator."
            );
        }

        // 1. Lấy các đơn vị đang được phân công cho Coordinator.
        List<UserOrganizationUnit> assignments =
                userOrganizationUnitRepository.findByUser_IdAndStatus(
                        currentUser.getId(),
                        STATUS_ACTIVE
                );

        if (assignments.isEmpty()) {
            return Set.of();
        }

        // 2. Lấy danh sách ID đơn vị gốc được phân công.
        Set<UUID> assignedRootIds = new HashSet<>();

        for (UserOrganizationUnit assignment : assignments) {

            if (assignment.getOrganizationUnit() == null) {
                continue;
            }

            UUID unitId = assignment.getOrganizationUnit().getId();

            if (unitId != null) {
                assignedRootIds.add(unitId);
            }
        }

        if (assignedRootIds.isEmpty()) {
            return Set.of();
        }

        // 3. Lấy tất cả đơn vị đang hoạt động.
        List<OrganizationUnit> activeUnits =
                organizationUnitRepository.findByStatusOrderByUnitNameAsc(
                        STATUS_ACTIVE
                );

        if (activeUnits.isEmpty()) {
            return Set.of();
        }

        // 4. Tạo cấu trúc cây: đơn vị cha -> danh sách đơn vị con.
        Map<UUID, List<UUID>> childrenByParentId = new HashMap<>();
        Set<UUID> activeUnitIds = new HashSet<>();

        for (OrganizationUnit unit : activeUnits) {

            UUID unitId = unit.getId();

            if (unitId == null) {
                continue;
            }

            activeUnitIds.add(unitId);

            if (unit.getParentUnit() == null) {
                continue;
            }

            UUID parentId = unit.getParentUnit().getId();

            if (parentId == null) {
                continue;
            }

            childrenByParentId
                    .computeIfAbsent(parentId, key -> new ArrayList<>())
                    .add(unitId);
        }

        // 5. Duyệt cây từ các đơn vị được phân công.
        // Bao gồm cả đơn vị gốc và toàn bộ đơn vị con.
        Set<UUID> accessibleUnitIds = new HashSet<>();
        Queue<UUID> queue = new ArrayDeque<>();

        for (UUID rootId : assignedRootIds) {

            // Không cấp quyền cho đơn vị đã ngừng hoạt động.
            if (activeUnitIds.contains(rootId)
                    && accessibleUnitIds.add(rootId)) {
                queue.offer(rootId);
            }
        }

        while (!queue.isEmpty()) {

            UUID currentUnitId = queue.poll();

            List<UUID> childIds =
                    childrenByParentId.getOrDefault(
                            currentUnitId,
                            List.of()
                    );

            for (UUID childId : childIds) {

                // HashSet giúp tránh duyệt lặp hoặc vòng lặp dữ liệu.
                if (accessibleUnitIds.add(childId)) {
                    queue.offer(childId);
                }
            }
        }

        return Set.copyOf(accessibleUnitIds);
    }

    /**
     * Kiểm tra Coordinator có quyền truy cập một đơn vị cụ thể hay không.
     */
    public boolean canAccessOrganizationUnit(
            User currentUser,
            UUID organizationUnitId
    ) {

        if (organizationUnitId == null) {
            return false;
        }

        return getAccessibleOrganizationUnitIds(currentUser)
                .contains(organizationUnitId);
    }
}
