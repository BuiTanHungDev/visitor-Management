
package com.visitor.management.organization.service;

import com.visitor.management.organization.dto.OrganizationAssignmentRequest;
import com.visitor.management.organization.dto.OrganizationAssignmentResponse;
import com.visitor.management.organization.entity.OrganizationUnit;
import com.visitor.management.organization.entity.UserOrganizationUnit;
import com.visitor.management.organization.repository.OrganizationUnitRepository;
import com.visitor.management.organization.repository.UserOrganizationUnitRepository;
import com.visitor.management.user.entity.User;
import com.visitor.management.user.repository.UserRepository;

import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class OrganizationAssignmentService {

    private static final String ACTIVE = "ACTIVE";
    private static final String INACTIVE = "INACTIVE";

    private static final List<String> ASSIGNMENT_ROLES = List.of(
            "COORDINATOR",
            "DUTY_OFFICER"
    );

    private final UserRepository userRepository;
    private final OrganizationUnitRepository organizationUnitRepository;
    private final UserOrganizationUnitRepository assignmentRepository;

    /**
     * Phân công COORDINATOR hoặc DUTY_OFFICER phụ trách một đơn vị.
     */
    @Transactional
    public OrganizationAssignmentResponse assign(
            OrganizationAssignmentRequest request) {

        if (request == null
                || request.getUserId() == null
                || request.getOrganizationUnitId() == null) {
            throw new IllegalArgumentException(
                    "ID tài khoản và ID đơn vị không được để trống.");
        }

        UUID userId = request.getUserId();
        UUID organizationUnitId = request.getOrganizationUnitId();

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new EntityNotFoundException(
                        "Không tìm thấy tài khoản được phân công."));

        OrganizationUnit organizationUnit =
                organizationUnitRepository.findById(organizationUnitId)
                        .orElseThrow(() -> new EntityNotFoundException(
                                "Không tìm thấy đơn vị được phân công."));

        boolean hasAssignmentRole = ASSIGNMENT_ROLES.stream()
                .anyMatch(role ->
                        userRepository.existsUserWithRole(userId, role));

        if (!hasAssignmentRole) {
            throw new IllegalArgumentException(
                    "Tài khoản phải có vai trò COORDINATOR hoặc DUTY_OFFICER để được phân công đơn vị.");
        }

        if (!ACTIVE.equalsIgnoreCase(organizationUnit.getStatus())) {
            throw new IllegalArgumentException(
                    "Chỉ được phân công đơn vị đang hoạt động.");
        }

        UserOrganizationUnit assignment = assignmentRepository
                .findByUser_IdAndOrganizationUnit_Id(
                        userId,
                        organizationUnitId)
                .orElse(null);

        if (assignment != null) {
            if (ACTIVE.equalsIgnoreCase(assignment.getStatus())) {
                throw new IllegalArgumentException(
                        "Tài khoản đã được phân công đơn vị này.");
            }

            assignment.setStatus(ACTIVE);
        } else {
            assignment = new UserOrganizationUnit();
            assignment.setUser(user);
            assignment.setOrganizationUnit(organizationUnit);
            assignment.setStatus(ACTIVE);
        }

        return OrganizationAssignmentResponse.from(
                assignmentRepository.save(assignment));
    }

    /**
     * Ngừng phân công bằng cách chuyển trạng thái sang INACTIVE.
     */
    @Transactional
    public OrganizationAssignmentResponse deactivate(UUID assignmentId) {

        UserOrganizationUnit assignment = assignmentRepository.findById(assignmentId)
                .orElseThrow(() -> new EntityNotFoundException(
                        "Không tìm thấy thông tin phân công."));

        if (!ACTIVE.equalsIgnoreCase(assignment.getStatus())) {
            throw new IllegalArgumentException(
                    "Phân công này đã được ngừng trước đó.");
        }

        assignment.setStatus(INACTIVE);

        return OrganizationAssignmentResponse.from(
                assignmentRepository.save(assignment));
    }

    /**
     * Lấy danh sách phân công đang hoạt động của tài khoản.
     */
    public List<OrganizationAssignmentResponse> getAssignments(UUID userId) {

        if (!userRepository.existsById(userId)) {
            throw new EntityNotFoundException(
                    "Không tìm thấy tài khoản: " + userId);
        }

        return assignmentRepository
                .findByUser_IdAndStatus(userId, ACTIVE)
                .stream()
                .map(OrganizationAssignmentResponse::from)
                .toList();
    }

    /**
     * Phân công đơn vị thông qua UserManagementController.
     */
    @Transactional
    public List<OrganizationAssignmentResponse> assignOrganizationUnit(
            UUID userId,
            OrganizationAssignmentRequest request) {

        if (request == null || request.getUserId() == null) {
            throw new IllegalArgumentException(
                    "ID tài khoản không được để trống.");
        }

        if (!userId.equals(request.getUserId())) {
            throw new IllegalArgumentException(
                    "ID tài khoản trong yêu cầu không khớp với URL.");
        }

        assign(request);

        return getAssignments(userId);
    }

    /**
     * Thu hồi phân công thông qua UserManagementController.
     */
    @Transactional
    public List<OrganizationAssignmentResponse> revokeAssignment(
            UUID userId,
            UUID assignmentId) {

        UserOrganizationUnit assignment = assignmentRepository.findById(assignmentId)
                .orElseThrow(() -> new EntityNotFoundException(
                        "Không tìm thấy thông tin phân công."));

        if (!assignment.getUser().getId().equals(userId)) {
            throw new IllegalArgumentException(
                    "Phân công này không thuộc tài khoản được chỉ định.");
        }

        deactivate(assignmentId);

        return getAssignments(userId);
    }
}
