
package com.visitor.management.user.service;

import com.visitor.management.user.dto.AssignRoleRequest;
import com.visitor.management.user.dto.ChangePasswordRequest;
import com.visitor.management.user.dto.CreateUserRequest;
import com.visitor.management.user.dto.ResetPasswordRequest;
import com.visitor.management.user.dto.RoleResponse;
import com.visitor.management.user.dto.UpdateUserRequest;
import com.visitor.management.user.dto.UserResponse;

import com.visitor.management.user.entity.Role;
import com.visitor.management.user.entity.User;
import com.visitor.management.user.entity.UserRole;
import com.visitor.management.user.entity.UserRoleId;

import com.visitor.management.user.repository.RoleRepository;
import com.visitor.management.user.repository.UserRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.Locale;
import com.visitor.management.organization.entity.UserOrganizationUnit;
import com.visitor.management.organization.repository.OrganizationAssignmentRepository;
import com.visitor.management.user.dto.OrganizationAssignmentResponse;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class UserService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final OrganizationAssignmentRepository organizationAssignmentRepository;

    // Tạo tài khoản
    @Transactional
    public UserResponse createUser(CreateUserRequest request) {

        if (userRepository.existsByUsernameIgnoreCase(
                request.getUsername().trim())) {
            throw new IllegalArgumentException("Tên đăng nhập đã tồn tại");
        }

        String email = normalizeEmail(request.getEmail());

        if (email != null && userRepository.existsByEmailIgnoreCase(email)) {
            throw new IllegalArgumentException("Email đã được sử dụng");
        }

        User user = new User();

        user.setUsername(request.getUsername().trim());
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setFullName(request.getFullName().trim());
        user.setEmail(email);
        user.setPhone(normalizeText(request.getPhone()));
        user.setStatus("ACTIVE");

        User savedUser = userRepository.save(user);

        return toResponse(savedUser);
    }

    // Lấy tài khoản theo ID
    public UserResponse getUserById(UUID userId) {

        User user = findUserById(userId);

        return toResponse(user);
    }

    // Danh sách tài khoản có phân trang
    /**
     * Lấy danh sách tài khoản theo nhóm.
     */
    public Page<UserResponse> getUsersByGroup(
            String group,
            Pageable pageable) {
        String normalizedGroup = group == null
                ? "ALL"
                : group.trim().toUpperCase(Locale.ROOT);

        return switch (normalizedGroup) {

            case "ALL" ->
                userRepository.findAll(pageable)
                        .map(this::toResponse);

            case "RELATIVE" ->
                userRepository.findUsersByRoleCode(
                        "RELATIVE",
                        pageable).map(this::toResponse);

            case "STAFF" ->
                userRepository.findUsersByRoleCodes(
                        List.of(
                                "ADMIN",
                                "APPROVER",
                                "COMMANDER",
                                "COORDINATOR",
                                "GATE_OFFICER",
                                "REGISTRATION_OFFICER",
                                "DUTY_OFFICER",
                                "SOLDIER_IMPORTER",
                                "SOLDIER_EDITOR"),
                        pageable).map(this::toResponse);

            default -> throw new IllegalArgumentException(
                    "Nhóm tài khoản không hợp lệ: " + group);
        };
    }

    // Cập nhật thông tin tài khoản
    @Transactional
    public UserResponse updateUser(
            UUID userId,
            UpdateUserRequest request) {

        User user = findUserById(userId);

        String email = normalizeEmail(request.getEmail());

        if (email != null) {
            userRepository.findByEmailIgnoreCase(email)
                    .filter(existingUser -> !existingUser.getId().equals(userId))
                    .ifPresent(existingUser -> {
                        throw new IllegalArgumentException(
                                "Email đã được sử dụng");
                    });
        }

        user.setFullName(request.getFullName().trim());
        user.setEmail(email);
        user.setPhone(normalizeText(request.getPhone()));

        return toResponse(userRepository.save(user));
    }

    // Đổi mật khẩu
    @Transactional
    public void changePassword(
            UUID userId,
            ChangePasswordRequest request) {

        User user = findUserById(userId);

        if (!passwordEncoder.matches(
                request.getCurrentPassword(),
                user.getPasswordHash())) {
            throw new IllegalArgumentException(
                    "Mật khẩu hiện tại không chính xác");
        }

        if (passwordEncoder.matches(
                request.getNewPassword(),
                user.getPasswordHash())) {
            throw new IllegalArgumentException(
                    "Mật khẩu mới phải khác mật khẩu hiện tại");
        }

        user.setPasswordHash(
                passwordEncoder.encode(request.getNewPassword()));

        userRepository.save(user);
    }

    // ADMIN đặt lại mật khẩu cho tài khoản người dùng
    @Transactional
    public void resetPassword(
            UUID userId,
            ResetPasswordRequest request) {

        User user = findUserById(userId);

        user.setPasswordHash(
                passwordEncoder.encode(request.getNewPassword()));

        userRepository.save(user);
    }

    // Khóa tài khoản
    @Transactional
    public UserResponse lockUser(UUID userId) {

        User user = findUserById(userId);

        user.setStatus("LOCKED");

        return toResponse(userRepository.save(user));
    }

    // Mở khóa tài khoản
    @Transactional
    public UserResponse unlockUser(UUID userId) {

        User user = findUserById(userId);

        if (!"LOCKED".equals(user.getStatus())) {
            throw new IllegalArgumentException(
                    "Tài khoản hiện không ở trạng thái bị khóa");
        }

        user.setStatus("ACTIVE");

        return toResponse(userRepository.save(user));
    }

    // =============================================
    // QUẢN LÝ VAI TRÒ TÀI KHOẢN
    // =============================================

    // Xem danh sách vai trò của một tài khoản
    public List<RoleResponse> getUserRoles(UUID userId) {

        User user = findUserWithRoles(userId);

        return user.getUserRoles()
                .stream()
                .map(UserRole::getRole)
                .map(RoleResponse::from)
                .sorted((a, b) -> a.getCode().compareTo(b.getCode()))
                .toList();
    }

    // Bổ sung vai trò cho tài khoản, không xóa vai trò cũ
    @Transactional
    public List<RoleResponse> assignRole(
            UUID userId,
            AssignRoleRequest request) {

        User user = findUserWithRoles(userId);

        Role role = roleRepository.findById(request.getRoleId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Không tìm thấy vai trò: " + request.getRoleId()));

        // Không cho phép tự gán quyền ADMIN qua API phân công thông thường
        if ("ADMIN".equalsIgnoreCase(role.getCode())) {
            throw new IllegalArgumentException(
                    "Không thể phân công vai trò ADMIN bằng chức năng này");
        }

        boolean alreadyAssigned = user.getUserRoles()
                .stream()
                .anyMatch(userRole -> userRole.getRole().getId().equals(role.getId()));

        if (!alreadyAssigned) {

            UserRoleId userRoleId = new UserRoleId();
            userRoleId.setUserId(user.getId());
            userRoleId.setRoleId(role.getId());

            UserRole userRole = new UserRole();
            userRole.setId(userRoleId);
            userRole.setUser(user);
            userRole.setRole(role);

            user.getUserRoles().add(userRole);

            userRepository.save(user);
        }

        return getUserRoles(userId);
    }

    // Thu hồi một vai trò khỏi tài khoản
    @Transactional
    public List<RoleResponse> removeRole(
            UUID userId,
            UUID roleId) {

        User user = findUserWithRoles(userId);

        Role role = roleRepository.findById(roleId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Không tìm thấy vai trò: " + roleId));

        // Không cho phép thu hồi ADMIN qua API thông thường
        if ("ADMIN".equalsIgnoreCase(role.getCode())) {
            throw new IllegalArgumentException(
                    "Không thể thu hồi vai trò ADMIN bằng chức năng này");
        }

        boolean removed = user.getUserRoles()
                .removeIf(userRole -> userRole.getRole().getId().equals(roleId));

        if (!removed) {
            throw new IllegalArgumentException(
                    "Tài khoản chưa được gán vai trò này");
        }

        // User.userRoles có orphanRemoval = true
        // Khi xóa khỏi collection, Hibernate sẽ xóa liên kết user_roles
        userRepository.save(user);

        return getUserRoles(userId);
    }

    // Tìm tài khoản hoặc báo lỗi
    private User findUserById(UUID userId) {

        return userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Không tìm thấy tài khoản: " + userId));
    }

    // Tìm tài khoản kèm vai trò và quyền hạn
    private User findUserWithRoles(UUID userId) {

        return userRepository.findByIdWithRoles(userId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Không tìm thấy tài khoản: " + userId));
    }

    // Chuyển Entity sang Response DTO
    private UserResponse toResponse(User user) {

        List<String> roleCodes = user.getUserRoles()
                .stream()
                .map(UserRole::getRole)
                .map(Role::getCode)
                .distinct()
                .sorted()
                .toList();

        List<OrganizationAssignmentResponse> organizationAssignments = organizationAssignmentRepository
                .findByUser_IdAndStatusOrderByOrganizationUnit_UnitCodeAsc(
                        user.getId(),
                        "ACTIVE")
                .stream()
                .map(UserOrganizationUnit::getOrganizationUnit)
                .map(OrganizationAssignmentResponse::from)
                .toList();

        return UserResponse.builder()
                .id(user.getId())
                .username(user.getUsername())
                .fullName(user.getFullName())
                .email(user.getEmail())
                .phone(user.getPhone())
                .status(user.getStatus())
                .lastLoginAt(user.getLastLoginAt())
                .createdAt(user.getCreatedAt())
                .updatedAt(user.getUpdatedAt())
                .roleCodes(roleCodes)
                .organizationAssignments(organizationAssignments)
                .build();
    }

    private String normalizeEmail(String email) {

        if (email == null || email.isBlank()) {
            return null;
        }

        return email.trim().toLowerCase();
    }

    private String normalizeText(String value) {

        if (value == null || value.isBlank()) {
            return null;
        }

        return value.trim();
    }
}
