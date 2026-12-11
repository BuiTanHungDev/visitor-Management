
package com.visitor.management.dashboard.controller;

import com.visitor.management.dashboard.dto.DashboardSummaryResponse;
import com.visitor.management.dashboard.service.DashboardService;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.time.ZoneId;

@RestController
@RequestMapping("/api/v1/dashboard")
public class DashboardController {

    private static final ZoneId VIETNAM_ZONE =
            ZoneId.of("Asia/Ho_Chi_Minh");

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    /**
     * Lấy thống kê Dashboard theo phạm vi tài khoản đăng nhập.
     *
     * Nếu không truyền ngày:
     * - toDate: ngày hiện tại.
     * - fromDate: ngày đầu tháng của toDate.
     */
    @GetMapping("/summary")
    @PreAuthorize("""
            hasAnyRole(
                'ADMIN',
                'COMMANDER',
                'COORDINATOR',
                'GATE_OFFICER',
                'RELATIVE'
            )
            """)
    public ResponseEntity<DashboardSummaryResponse> getSummary(

            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate fromDate,

            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate toDate

    ) {

        LocalDate today = LocalDate.now(VIETNAM_ZONE);

        if (toDate == null) {
            toDate = today;
        }

        if (fromDate == null) {
            fromDate = toDate.withDayOfMonth(1);
        }

        DashboardSummaryResponse response =
                dashboardService.getSummary(fromDate, toDate);

        return ResponseEntity.ok(response);
    }
}
