
package com.visitor.management.dashboard.service;

import com.visitor.management.organization.entity.OrganizationUnit;
import com.visitor.management.organization.entity.UserOrganizationUnit;
import com.visitor.management.organization.repository.OrganizationUnitRepository;
import com.visitor.management.organization.repository.UserOrganizationUnitRepository;
import com.visitor.management.user.entity.User;
import com.visitor.management.user.entity.UserRole;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class DashboardScopeService {

    private final OrganizationUnitRepository organizationUnitRepository;
    private final UserOrganizationUnitRepository userOrganizationUnitRepository;

    public DashboardScopeService(
            OrganizationUnitRepository organizationUnitRepository,
            UserOrganizationUnitRepository userOrganizationUnitRepository
    ) {
        this.organizationUnitRepository = organizationUnitRepository;
        this.userOrganizationUnitRepository = userOrganizationUnitRepository;
    }

    public record AccessScope(
            String scope,
            List<UUID> organizationUnitIds,
            UUID visitorId
    ) {}

    @Transactional(readOnly = true)
    public AccessScope resolveCurrentUserScope() {

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null
                || !(authentication.getPrincipal() instanceof User user)) {
            throw new AccessDeniedException(
                    "Không xác định được tài khoản đăng nhập."
            );
        }

        Set<String> roleCodes = user.getUserRoles()
                .stream()
                .map(UserRole::getRole)
                .map(role -> role.getCode())
                .collect(Collectors.toSet());

        List<OrganizationUnit> activeUnits =
                organizationUnitRepository
                        .findByStatusOrderByUnitNameAsc("ACTIVE");

        List<UUID> allActiveUnitIds = activeUnits.stream()
                .map(OrganizationUnit::getId)
                .toList();

        // ADMIN và COMMANDER được xem toàn Trung đoàn.
        if (roleCodes.contains("ADMIN")
                || roleCodes.contains("COMMANDER")) {

            return new AccessScope(
                    "REGIMENT",
                    allActiveUnitIds,
                    null
            );
        }

        // COORDINATOR chỉ xem đơn vị được phân công và cấp dưới.
        if (roleCodes.contains("COORDINATOR")) {

            List<UserOrganizationUnit> assignments =
                    userOrganizationUnitRepository
                            .findByUser_IdAndStatus(user.getId(), "ACTIVE");

            Set<UUID> assignedUnitIds = assignments.stream()
                    .map(assignment ->
                            assignment.getOrganizationUnit().getId())
                    .collect(Collectors.toSet());

            if (assignedUnitIds.isEmpty()) {
                throw new AccessDeniedException(
                        "Tài khoản chưa được phân công đơn vị."
                );
            }

            Map<UUID, List<OrganizationUnit>> childrenByParent =
                    activeUnits.stream()
                            .filter(unit -> unit.getParentUnit() != null)
                            .collect(Collectors.groupingBy(
                                    unit -> unit.getParentUnit().getId()
                            ));

            Set<UUID> permittedUnitIds = new HashSet<>();
            List<UUID> queue = new ArrayList<>();

            for (UUID assignedId : assignedUnitIds) {
                if (allActiveUnitIds.contains(assignedId)
                        && permittedUnitIds.add(assignedId)) {
                    queue.add(assignedId);
                }
            }

            for (int i = 0; i < queue.size(); i++) {
                UUID parentId = queue.get(i);

                for (OrganizationUnit child :
                        childrenByParent.getOrDefault(parentId, List.of())) {

                    if (permittedUnitIds.add(child.getId())) {
                        queue.add(child.getId());
                    }
                }
            }

            if (permittedUnitIds.isEmpty()) {
                throw new AccessDeniedException(
                        "Không tìm thấy đơn vị ACTIVE trong phạm vi được phân công."
                );
            }

            return new AccessScope(
                    "ASSIGNED_UNITS",
                    List.copyOf(permittedUnitIds),
                    null
            );
        }

        // Cán bộ cổng xem thống kê hoạt động cổng toàn Trung đoàn.
        if (roleCodes.contains("GATE_OFFICER")) {
            return new AccessScope(
                    "GATE",
                    allActiveUnitIds,
                    null
            );
        }

        // Thân nhân chỉ xem dữ liệu của chính mình.
        if (roleCodes.contains("RELATIVE")) {

            if (user.getVisitor() == null) {
                throw new AccessDeniedException(
                        "Tài khoản chưa có hồ sơ thân nhân."
                );
            }

            return new AccessScope(
                    "PERSONAL",
                    List.of(),
                    user.getVisitor().getId()
            );
        }

        throw new AccessDeniedException(
                "Tài khoản không được cấp quyền xem Dashboard."
        );
    }
}
