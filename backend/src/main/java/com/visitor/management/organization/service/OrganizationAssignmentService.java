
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

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class OrganizationAssignmentService {

    private static final String ACTIVE = "ACTIVE";
    private static final String INACTIVE = "INACTIVE";
    private static final String COORDINATOR = "COORDINATOR";

    private final UserRepository userRepository;
    private final OrganizationUnitRepository organizationUnitRepository;
    private final UserOrganizationUnitRepository assignmentRepository;

    /**
     * Phân công cán bộ điều phối phụ trách một đơn vị.
     * Nếu phân công đã tồn tại nhưng INACTIVE thì kích hoạt lại.
     */
    @Transactional
    public OrganizationAssignmentResponse assign(
            OrganizationAssignmentRequest request) {

        UUID userId = request.getUserId();
        UUID organizationUnitId = request.getOrganizationUnitId();

        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new EntityNotFoundException(
                                "Không tìm thấy tài khoản được phân công."));

        OrganizationUnit organizationUnit =
                organizationUnitRepository.findById(organizationUnitId)
                        .orElseThrow(() ->
                                new EntityNotFoundException(
                                        "Không tìm thấy đơn vị được phân công."));

        if (!userRepository.existsUserWithRole(userId, COORDINATOR)) {
            throw new IllegalArgumentException(
                    "Tài khoản được chọn không có vai trò COORDINATOR.");
        }

        UserOrganizationUnit assignment =
                assignmentRepository
                        .findByUser_IdAndOrganizationUnit_Id(
                                userId, organizationUnitId)
                        .orElse(null);

        if (assignment != null) {
            if (ACTIVE.equals(assignment.getStatus())) {
                return toResponse(assignment);
            }

            assignment.setStatus(ACTIVE);
            return toResponse(assignmentRepository.save(assignment));
        }

        assignment = new UserOrganizationUnit();
        assignment.setUser(user);
        assignment.setOrganizationUnit(organizationUnit);
        assignment.setStatus(ACTIVE);

        return toResponse(assignmentRepository.save(assignment));
    }

    /**
     * Ngừng phân công cán bộ phụ trách đơn vị.
     */
    @Transactional
    public OrganizationAssignmentResponse deactivate(UUID assignmentId) {

        UserOrganizationUnit assignment =
                assignmentRepository.findById(assignmentId)
                        .orElseThrow(() ->
                                new EntityNotFoundException(
                                        "Không tìm thấy thông tin phân công."));

        assignment.setStatus(INACTIVE);

        return toResponse(assignmentRepository.save(assignment));
    }

    /**
     * Chuyển entity sang DTO trả về API.
     */
    private OrganizationAssignmentResponse toResponse(
            UserOrganizationUnit assignment) {

        OrganizationAssignmentResponse response =
                new OrganizationAssignmentResponse();

        response.setId(assignment.getId());
        response.setUserId(assignment.getUser().getId());
        response.setUsername(assignment.getUser().getUsername());
        response.setFullName(assignment.getUser().getFullName());

        response.setOrganizationUnitId(
                assignment.getOrganizationUnit().getId());

        response.setOrganizationUnitCode(
                assignment.getOrganizationUnit().getUnitCode());

        response.setOrganizationUnitName(
                assignment.getOrganizationUnit().getUnitName());

        response.setOrganizationUnitType(
                assignment.getOrganizationUnit().getUnitType());

        response.setStatus(assignment.getStatus());
        response.setCreatedAt(assignment.getCreatedAt());
        response.setUpdatedAt(assignment.getUpdatedAt());

        return response;
    }
}
