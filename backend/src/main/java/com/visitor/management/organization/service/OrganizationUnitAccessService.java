
package com.visitor.management.organization.service;

import com.visitor.management.common.security.CurrentUserService;
import com.visitor.management.organization.entity.OrganizationUnit;
import com.visitor.management.organization.entity.UserOrganizationUnit;
import com.visitor.management.organization.repository.OrganizationUnitRepository;
import com.visitor.management.organization.repository.UserOrganizationUnitRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class OrganizationUnitAccessService {

    private final UserOrganizationUnitRepository assignmentRepository;
    private final OrganizationUnitRepository organizationUnitRepository;
    private final CurrentUserService currentUserService;

    /**
     * Kiểm tra tài khoản có quyền truy cập đơn vị mục tiêu hay không.
     *
     * Quy tắc:
     * - Được phân công trực tiếp tại đơn vị: có quyền.
     * - Được phân công tại đơn vị cấp trên: có quyền với đơn vị cấp dưới.
     * - Không có phân công phù hợp: không có quyền.
     */
    public boolean canAccessUnit(
            UUID userId,
            UUID targetUnitId) {

        if (userId == null || targetUnitId == null) {
            return false;
        }

        List<UserOrganizationUnit> assignments =
                assignmentRepository.findByUser_IdAndStatus(
                        userId,
                        "ACTIVE"
                );

        if (assignments.isEmpty()) {
            return false;
        }

        Set<UUID> assignedUnitIds = new HashSet<>();

        for (UserOrganizationUnit assignment : assignments) {
            if (assignment.getOrganizationUnit() != null) {
                assignedUnitIds.add(
                        assignment.getOrganizationUnit().getId()
                );
            }
        }

        OrganizationUnit currentUnit =
                organizationUnitRepository.findById(targetUnitId)
                        .orElse(null);

        if (currentUnit == null) {
            return false;
        }

        Set<UUID> visitedUnitIds = new HashSet<>();

        // Đi từ đơn vị mục tiêu ngược lên các đơn vị cấp trên.
        // Nếu gặp đơn vị được phân công thì tài khoản có quyền.
        while (currentUnit != null) {

            UUID currentUnitId = currentUnit.getId();

            // Ngăn vòng lặp nếu dữ liệu cây đơn vị bị lỗi.
            if (!visitedUnitIds.add(currentUnitId)) {
                break;
            }

            if (assignedUnitIds.contains(currentUnitId)) {
                return true;
            }

            currentUnit = currentUnit.getParentUnit();
        }

        return false;
    }

    /**
     * Kiểm tra quyền của người đang đăng nhập.
     * Không có quyền sẽ phát sinh HTTP 403 khi được xử lý
     * bởi Spring Security.
     */
    public void assertCurrentUserCanAccessUnit(UUID targetUnitId) {

        UUID currentUserId =
                currentUserService.getCurrentUserId();

        boolean allowed = canAccessUnit(
                currentUserId,
                targetUnitId
        );

        if (!allowed) {
            throw new AccessDeniedException(
                    "Bạn không được phân công phụ trách đơn vị này."
            );
        }
    }
}
