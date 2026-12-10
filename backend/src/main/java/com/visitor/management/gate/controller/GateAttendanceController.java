
package com.visitor.management.gate.controller;

import com.visitor.management.gate.dto.AttendanceResponse;
import com.visitor.management.gate.dto.CheckInRequest;
import com.visitor.management.gate.service.VisitAttendanceService;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/gate")
@RequiredArgsConstructor
public class GateAttendanceController {

    private final VisitAttendanceService attendanceService;

    /**
     * Lấy danh sách điểm danh của một lượt đăng ký.
     * Bao gồm cả người đã đến và chưa đến.
     */
    @GetMapping("/registrations/{registrationId}/attendance")
    @PreAuthorize("hasAuthority('GATE_VERIFY')")
    public ResponseEntity<List<AttendanceResponse>> getAttendance(
            @PathVariable UUID registrationId
    ) {

        List<AttendanceResponse> response =
                attendanceService.getAttendanceByRegistration(
                        registrationId
                );

        return ResponseEntity.ok(response);
    }

    /**
     * Ghi nhận một người tham gia đã thực tế đến cổng.
     */
    @PostMapping("/registrations/{registrationId}/attendance/check-in")
    @PreAuthorize("hasAuthority('GATE_VERIFY')")
    public ResponseEntity<AttendanceResponse> checkIn(
            @PathVariable UUID registrationId,
            @Valid @RequestBody CheckInRequest request
    ) {

        AttendanceResponse response =
                attendanceService.checkIn(
                        registrationId,
                        request
                );

        return ResponseEntity.ok(response);
    }

    /**
     * Cán bộ cổng chính Checkout toàn bộ nhóm thân nhân.
     *
     * Chỉ thành công khi tất cả người tham gia còn hiệu lực
     * đều đã Check-in và đang ở trạng thái CHECKED_IN.
     */
    @PostMapping("/registrations/{registrationId}/checkout")
    @PreAuthorize("hasAuthority('GATE_EXIT_CONFIRM')")
    public ResponseEntity<List<AttendanceResponse>> checkoutRegistration(
            @PathVariable UUID registrationId
    ) {

        List<AttendanceResponse> response =
                attendanceService.checkoutRegistration(
                        registrationId
                );

        return ResponseEntity.ok(response);
    }
}
