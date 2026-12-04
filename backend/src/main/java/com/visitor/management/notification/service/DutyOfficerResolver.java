
package com.visitor.management.notification.service;

import com.visitor.management.organization.entity.OrganizationUnit;
import com.visitor.management.organization.entity.UserOrganizationUnit;
import com.visitor.management.organization.repository.UserOrganizationUnitRepository;
import com.visitor.management.user.entity.User;
import com.visitor.management.user.repository.UserRoleRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DutyOfficerResolver {

    private static final String STATUS_ACTIVE = "ACTIVE";
    private static final String ROLE_DUTY_OFFICER = "DUTY_OFFICER";

    private static final String UNIT_REGIMENT = "REGIMENT";
    private static final String UNIT_BATTALION = "BATTALION";
    private static final String UNIT_COMPANY = "COMPANY";

    private final UserOrganizationUnitRepository
            userOrganizationUnitRepository;

    private final UserRoleRepository userRoleRepository;

    /**
     * Xác định trực ban nhận thông báo dựa trên đơn vị
     * của quân nhân.
     *
     * - Có tổ tiên là BATTALION: lấy trực ban tiểu đoàn gần nhất.
     * - Không có BATTALION: chỉ chấp nhận nhánh COMPANY
     *   trực thuộc REGIMENT và lấy trực ban khối trực thuộc.
     *
     * Không tự động chuyển sang COORDINATOR hoặc tài khoản khác.
     */
    public User resolveDutyOfficer(OrganizationUnit soldierUnit) {

        if (soldierUnit == null) {
            throw new IllegalStateException(
                    "Quân nhân chưa được phân công đơn vị."
            );
        }

        OrganizationUnit targetUnit =
                resolveTargetUnit(soldierUnit);

        return findExactlyOneActiveDutyOfficer(targetUnit);
    }

    /**
     * Xác định đơn vị đích nhận thông báo.
     */
    private OrganizationUnit resolveTargetUnit(
            OrganizationUnit soldierUnit) {

        OrganizationUnit currentUnit = soldierUnit;

        // Đơn vị trực tiếp thuộc Trung đoàn trong nhánh hiện tại.
        OrganizationUnit branchUnderRegiment = null;

        while (currentUnit != null) {

            String unitType = normalize(
                    currentUnit.getUnitType()
            );

            // Ưu tiên tiểu đoàn gần nhất.
            if (UNIT_BATTALION.equals(unitType)) {
                return currentUnit;
            }

            // Đã đi đến cấp Trung đoàn.
            if (UNIT_REGIMENT.equals(unitType)) {

                if (branchUnderRegiment == null
                        || !UNIT_COMPANY.equals(
                                normalize(
                                        branchUnderRegiment.getUnitType()
                                )
                        )) {

                    throw new IllegalStateException(
                            "Không xác định được nhánh đại đội "
                                    + "trực thuộc Trung đoàn cho đơn vị: "
                                    + soldierUnit.getUnitName()
                    );
                }

                return currentUnit;
            }

            branchUnderRegiment = currentUnit;
            currentUnit = currentUnit.getParentUnit();
        }

        throw new IllegalStateException(
                "Không tìm thấy đơn vị cấp Trung đoàn "
                        + "hoặc Tiểu đoàn trong cây tổ chức của đơn vị: "
                        + soldierUnit.getUnitName()
        );
    }

    /**
     * Tìm đúng một tài khoản ACTIVE:
     * - Được phân công ACTIVE tại đơn vị đích.
     * - Có vai trò DUTY_OFFICER.
     */
    private User findExactlyOneActiveDutyOfficer(
            OrganizationUnit targetUnit) {

        List<UserOrganizationUnit> assignments =
                userOrganizationUnitRepository
                        .findByOrganizationUnit_IdAndStatus(
                                targetUnit.getId(),
                                STATUS_ACTIVE
                        );

        List<User> dutyOfficers = assignments.stream()
                .map(UserOrganizationUnit::getUser)
                .filter(user -> user != null)
                .filter(user ->
                        STATUS_ACTIVE.equalsIgnoreCase(
                                user.getStatus()
                        )
                )
                .filter(user ->
                        userRoleRepository
                                .existsByUser_IdAndRole_CodeIgnoreCase(
                                        user.getId(),
                                        ROLE_DUTY_OFFICER
                                )
                )
                .toList();

        if (dutyOfficers.isEmpty()) {
            throw new IllegalStateException(
                    "Không tìm thấy tài khoản trực ban đang hoạt động "
                            + "được phân công tại đơn vị: "
                            + targetUnit.getUnitName()
            );
        }

        if (dutyOfficers.size() > 1) {
            throw new IllegalStateException(
                    "Có nhiều hơn một tài khoản trực ban được phân công "
                            + "tại đơn vị: "
                            + targetUnit.getUnitName()
                            + ". Vui lòng kiểm tra lại phân công."
            );
        }

        return dutyOfficers.get(0);
    }

    private String normalize(String value) {
        return value == null
                ? ""
                : value.trim().toUpperCase();
    }
}
