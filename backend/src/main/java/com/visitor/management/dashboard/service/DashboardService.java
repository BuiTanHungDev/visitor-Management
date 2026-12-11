
package com.visitor.management.dashboard.service;

import com.visitor.management.dashboard.dto.DashboardSummaryResponse;
import com.visitor.management.dashboard.dto.DashboardSummaryResponse.DailyRegistrationStat;
import com.visitor.management.dashboard.dto.DashboardSummaryResponse.OrganizationUnitStat;
import com.visitor.management.dashboard.dto.DashboardSummaryResponse.RegistrationStatusStat;
import com.visitor.management.dashboard.repository.DashboardRepository;
import com.visitor.management.organization.entity.OrganizationUnit;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class DashboardService {

    private static final int TOP_ORGANIZATION_LIMIT = 8;

    private final DashboardRepository dashboardRepository;
    private final DashboardScopeService dashboardScopeService;

    @PersistenceContext
    private EntityManager entityManager;

    public DashboardService(
            DashboardRepository dashboardRepository,
            DashboardScopeService dashboardScopeService
    ) {
        this.dashboardRepository = dashboardRepository;
        this.dashboardScopeService = dashboardScopeService;
    }

    @Transactional(readOnly = true)
    public DashboardSummaryResponse getSummary(
            LocalDate fromDate,
            LocalDate toDate
    ) {

        if (fromDate == null || toDate == null) {
            throw new IllegalArgumentException(
                    "Ngày bắt đầu và ngày kết thúc không được để trống."
            );
        }

        if (fromDate.isAfter(toDate)) {
            throw new IllegalArgumentException(
                    "Ngày bắt đầu không được lớn hơn ngày kết thúc."
            );
        }

        // Lấy phạm vi dữ liệu theo tài khoản đăng nhập.
        DashboardScopeService.AccessScope accessScope =
                dashboardScopeService.resolveCurrentUserScope();

        String scope = accessScope.scope();

        List<UUID> unitIds = accessScope.organizationUnitIds();

        UUID visitorId = accessScope.visitorId();

        /*
         * GATE_OFFICER:
         * Chỉ xem hoạt động Check-in, Checkout và số người
         * hiện đang ở trong đơn vị.
         */
        if ("GATE".equals(scope)) {

            long checkedIn = dashboardRepository.countCheckedIn(
                    fromDate,
                    toDate,
                    scope,
                    unitIds,
                    visitorId
            );

            long checkedOut = dashboardRepository.countCheckedOut(
                    fromDate,
                    toDate,
                    scope,
                    unitIds,
                    visitorId
            );

            long currentlyInside =
                    dashboardRepository.countCurrentlyInside(
                            fromDate,
                            toDate,
                            scope,
                            unitIds,
                            visitorId
                    );

            return new DashboardSummaryResponse(
                    scope,
                    fromDate.toString(),
                    toDate.toString(),
                    0,
                    0,
                    checkedIn,
                    checkedOut,
                    currentlyInside,
                    List.of(),
                    List.of(),
                    List.of()
            );
        }

        // Tổng số hồ sơ đăng ký.
        long totalRegistrations =
                dashboardRepository.countRegistrations(
                        fromDate,
                        toDate,
                        scope,
                        unitIds,
                        visitorId
                );

        // Tổng số người tham gia ACTIVE.
        long totalParticipants =
                dashboardRepository.countActiveParticipants(
                        fromDate,
                        toDate,
                        scope,
                        unitIds,
                        visitorId
                );

        // Số người đã từng Check-in.
        long checkedIn =
                dashboardRepository.countCheckedIn(
                        fromDate,
                        toDate,
                        scope,
                        unitIds,
                        visitorId
                );

        // Số người đã Checkout.
        long checkedOut =
                dashboardRepository.countCheckedOut(
                        fromDate,
                        toDate,
                        scope,
                        unitIds,
                        visitorId
                );

        // Số người hiện đang ở trong đơn vị.
        long currentlyInside =
                dashboardRepository.countCurrentlyInside(
                        fromDate,
                        toDate,
                        scope,
                        unitIds,
                        visitorId
                );

        // Thống kê hồ sơ theo trạng thái.
        List<RegistrationStatusStat> statusStats =
                dashboardRepository.countRegistrationsByStatus(
                        fromDate,
                        toDate,
                        scope,
                        unitIds,
                        visitorId
                ).stream()
                        .map(row -> new RegistrationStatusStat(
                                (String) row[0],
                                toLong(row[1])
                        ))
                        .toList();

        // Thống kê hồ sơ và người tham gia theo ngày.
        List<DailyRegistrationStat> dailyStats =
                dashboardRepository.countDailyRegistrations(
                        fromDate,
                        toDate,
                        scope,
                        unitIds,
                        visitorId
                ).stream()
                        .map(row -> new DailyRegistrationStat(
                                row[0].toString(),
                                toLong(row[1]),
                                toLong(row[2])
                        ))
                        .toList();

        /*
         * Top 8 đơn vị theo lượt đăng ký.
         *
         * Mỗi đơn vị có đường dẫn đầy đủ từ cấp cao nhất
         * đến đơn vị trực tiếp quản lý quân nhân.
         */
        List<OrganizationUnitStat> organizationStats =
                dashboardRepository.countRegistrationsByOrganization(
                        fromDate,
                        toDate,
                        scope,
                        unitIds,
                        visitorId
                ).stream()
                        .map(row -> {
                            UUID organizationUnitId =
                                    toUuid(row[0]);

                            String organizationUnitPath =
                                    buildOrganizationUnitPath(
                                            organizationUnitId
                                    );

                            return new OrganizationUnitStat(
                                    organizationUnitId.toString(),
                                    (String) row[1],
                                    (String) row[2],
                                    (String) row[3],
                                    organizationUnitPath,
                                    toLong(row[4]),
                                    toLong(row[5]),
                                    toLong(row[6]),
                                    toLong(row[7])
                            );
                        })
                        .sorted(
                                (first, second) ->
                                        Long.compare(
                                                second.registrationCount(),
                                                first.registrationCount()
                                        )
                        )
                        .limit(TOP_ORGANIZATION_LIMIT)
                        .toList();

        return new DashboardSummaryResponse(
                scope,
                fromDate.toString(),
                toDate.toString(),
                totalRegistrations,
                totalParticipants,
                checkedIn,
                checkedOut,
                currentlyInside,
                statusStats,
                organizationStats,
                dailyStats
        );
    }

    /**
     * Tạo đường dẫn cây tổ chức từ đơn vị hiện tại
     * ngược lên đơn vị cấp cao nhất.
     *
     * Ví dụ:
     * Trung đoàn 95 (TEST-R95)
     * / Tiểu đoàn 8 (TEST-B8)
     * / Đại đội C5 (C5)
     * / Trung đội 1 (P1)
     * / Tiểu đội 1 (A1)
     */
    private String buildOrganizationUnitPath(UUID organizationUnitId) {

        if (organizationUnitId == null) {
            return "";
        }

        List<String> pathParts = new ArrayList<>();

        Set<UUID> visitedIds = new HashSet<>();

        OrganizationUnit currentUnit =
                entityManager.find(
                        OrganizationUnit.class,
                        organizationUnitId
                );

        while (currentUnit != null) {

            UUID currentId = currentUnit.getId();

            // Tránh vòng lặp vô hạn nếu dữ liệu cây bị lỗi.
            if (currentId == null || !visitedIds.add(currentId)) {
                break;
            }

            String unitName = currentUnit.getUnitName();
            String unitCode = currentUnit.getUnitCode();

            String label;

            if (unitCode != null && !unitCode.isBlank()) {
                label = unitName + " (" + unitCode + ")";
            } else {
                label = unitName;
            }

            pathParts.add(label);

            currentUnit = currentUnit.getParentUnit();
        }

        // Đảo thứ tự để hiển thị từ cấp cao nhất xuống cấp thấp nhất.

        return pathParts.stream()
        .map(part -> {
            int start = part.lastIndexOf('(');
            int end = part.lastIndexOf(')');

            if (start >= 0 && end > start) {
                return part.substring(start + 1, end).trim();
            }

            return part;
        })
        .collect(Collectors.joining("/"));
    }

    private UUID toUuid(Object value) {
        if (value instanceof UUID uuid) {
            return uuid;
        }

        if (value == null) {
            return null;
        }

        return UUID.fromString(value.toString());
    }

    private long toLong(Object value) {
        if (value == null) {
            return 0L;
        }

        return ((Number) value).longValue();
    }
}
