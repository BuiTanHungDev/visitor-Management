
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

@Service
public class DashboardService {

    private static final int TOP_ORGANIZATION_LIMIT = 8;

    /*
     * UUID dự phòng để tránh truyền danh sách rỗng
     * vào điều kiện IN :unitIds của JPQL.
     *
     * UUID này không thể trùng với đơn vị hợp lệ trong DB.
     */
    private static final UUID EMPTY_UNIT_ID =
            new UUID(0L, 0L);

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

        // 1. Kiểm tra khoảng thời gian.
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

        // 2. Xác định phạm vi dữ liệu của tài khoản hiện tại.
        DashboardScopeService.AccessScope accessScope =
                dashboardScopeService.resolveCurrentUserScope();

        String scope = accessScope.scope();

        List<UUID> unitIds = accessScope.organizationUnitIds();

        UUID visitorId = accessScope.visitorId();

        /*
         * Chuẩn hóa danh sách đơn vị.
         *
         * PERSONAL không có unitIds.
         * Các scope khác cũng có thể không có đơn vị ACTIVE.
         *
         * UUID dự phòng giúp tránh lỗi khi Hibernate xử lý
         * tham số IN với danh sách rỗng.
         */
        List<UUID> queryUnitIds =
                unitIds == null || unitIds.isEmpty()
                        ? List.of(EMPTY_UNIT_ID)
                        : unitIds;

        /*
         * 3. GATE_OFFICER
         *
         * Xem hoạt động Check-in, Checkout và số người
         * hiện đang ở trong đơn vị trên toàn Trung đoàn.
         *
         * Không hiển thị thống kê đăng ký và biểu đồ.
         */
        if ("GATE".equals(scope)) {

            long checkedIn =
                    dashboardRepository.countCheckedIn(
                            fromDate,
                            toDate,
                            scope,
                            queryUnitIds,
                            visitorId
                    );

            long checkedOut =
                    dashboardRepository.countCheckedOut(
                            fromDate,
                            toDate,
                            scope,
                            queryUnitIds,
                            visitorId
                    );

            long currentlyInside =
                    dashboardRepository.countCurrentlyInside(
                            fromDate,
                            toDate,
                            scope,
                            queryUnitIds,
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

        /*
         * 4. Thống kê tổng quan
         *
         * REGIMENT:
         * Toàn Trung đoàn.
         *
         * ASSIGNED_UNITS:
         * Đơn vị được phân công và các đơn vị cấp dưới.
         *
         * PERSONAL:
         * Hồ sơ do thân nhân hiện tại đăng ký.
         */

        long totalRegistrations =
                dashboardRepository.countRegistrations(
                        fromDate,
                        toDate,
                        scope,
                        queryUnitIds,
                        visitorId
                );

        long totalParticipants =
                dashboardRepository.countActiveParticipants(
                        fromDate,
                        toDate,
                        scope,
                        queryUnitIds,
                        visitorId
                );

        long checkedIn =
                dashboardRepository.countCheckedIn(
                        fromDate,
                        toDate,
                        scope,
                        queryUnitIds,
                        visitorId
                );

        long checkedOut =
                dashboardRepository.countCheckedOut(
                        fromDate,
                        toDate,
                        scope,
                        queryUnitIds,
                        visitorId
                );

        long currentlyInside =
                dashboardRepository.countCurrentlyInside(
                        fromDate,
                        toDate,
                        scope,
                        queryUnitIds,
                        visitorId
                );

        // 5. Thống kê hồ sơ theo trạng thái.
        List<RegistrationStatusStat> statusStats =
                dashboardRepository.countRegistrationsByStatus(
                        fromDate,
                        toDate,
                        scope,
                        queryUnitIds,
                        visitorId
                ).stream()
                        .map(row -> new RegistrationStatusStat(
                                (String) row[0],
                                toLong(row[1])
                        ))
                        .toList();

        // 6. Thống kê hồ sơ và người tham gia theo ngày.
        List<DailyRegistrationStat> dailyStats =
                dashboardRepository.countDailyRegistrations(
                        fromDate,
                        toDate,
                        scope,
                        queryUnitIds,
                        visitorId
                ).stream()
                        .map(row -> new DailyRegistrationStat(
                                row[0].toString(),
                                toLong(row[1]),
                                toLong(row[2])
                        ))
                        .toList();

        /*
         * 7. Thống kê theo đơn vị.
         *
         * Chỉ cần thiết với REGIMENT và ASSIGNED_UNITS.
         * PERSONAL không hiển thị biểu đồ đơn vị.
         */
        List<OrganizationUnitStat> organizationStats =
                List.of();

        if (!"PERSONAL".equals(scope)) {

            organizationStats =
                    dashboardRepository.countRegistrationsByOrganization(
                            fromDate,
                            toDate,
                            scope,
                            queryUnitIds,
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
                                        organizationUnitId == null
                                                ? null
                                                : organizationUnitId.toString(),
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
        }

        // 8. Trả kết quả Dashboard.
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
     * Kết quả hiển thị từ cấp cao nhất xuống cấp thấp nhất.
     *
     * Ví dụ:
     * Trung đoàn 95 (TEST-R95)
     * / Tiểu đoàn 8 (TEST-B8)
     * / Đại đội C5 (C5)
     * / Trung đội 1 (P1)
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

            // Tránh vòng lặp vô hạn nếu cây tổ chức bị lỗi.
            if (currentId == null || !visitedIds.add(currentId)) {
                break;
            }

            String unitName = currentUnit.getUnitName();
            String unitCode = currentUnit.getUnitCode();

            String label = unitName;

            if (unitCode != null && !unitCode.isBlank()) {
                label += " (" + unitCode + ")";
            }

            pathParts.add(label);

            currentUnit = currentUnit.getParentUnit();
        }

        // Đảo thứ tự để hiển thị từ cấp cao nhất xuống cấp thấp nhất.
        Collections.reverse(pathParts);

        return String.join(" / ", pathParts);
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
