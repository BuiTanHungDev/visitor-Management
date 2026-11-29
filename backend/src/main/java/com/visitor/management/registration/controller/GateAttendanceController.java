
package com.visitor.management.registration.controller;

import com.visitor.management.registration.dto.AttendanceResponse;
import com.visitor.management.registration.dto.CheckInRequest;
import com.visitor.management.registration.service.VisitAttendanceService;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/gate/registrations")
@RequiredArgsConstructor
public class GateAttendanceController {

    private final VisitAttendanceService attendanceService;

    /**
     * Lấy danh sách điểm danh của một lượt đăng ký.
     * Bao gồm cả người đã đến và chưa đến.
     */
    @GetMapping("/{registrationId}/attendance")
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
    @PostMapping("/{registrationId}/attendance/check-in")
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
}
