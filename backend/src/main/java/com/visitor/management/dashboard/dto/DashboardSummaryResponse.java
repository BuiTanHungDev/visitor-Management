
package com.visitor.management.dashboard.dto;

import java.util.List;

public record DashboardSummaryResponse(

        // Phạm vi dữ liệu mà tài khoản được phép xem.
        String scope,

        // Khoảng thời gian thống kê.
        String fromDate,
        String toDate,

        // Tổng quan đăng ký.
        long totalRegistrations,
        long totalParticipants,

        // Thống kê điểm danh.
        long checkedInCount,
        long checkedOutCount,
        long currentlyInsideCount,

        // Thống kê hồ sơ theo trạng thái.
        List<RegistrationStatusStat> registrationStatuses,

        // Thống kê theo đơn vị.
        List<OrganizationUnitStat> organizationUnits,

        // Thống kê theo ngày.
        List<DailyRegistrationStat> dailyRegistrations
) {

    public record RegistrationStatusStat(
            String status,
            long count
    ) {}

    public record OrganizationUnitStat(
            String organizationUnitId,
            String organizationUnitCode,
            String organizationUnitName,
            String organizationUnitType,

            // Đường dẫn đầy đủ từ đơn vị cấp trên đến đơn vị hiện tại.
            String organizationUnitPath,

            long registrationCount,
            long participantCount,
            long checkedInCount,
            long checkedOutCount
    ) {}

    public record DailyRegistrationStat(
            String date,
            long registrationCount,
            long participantCount
    ) {}
}
