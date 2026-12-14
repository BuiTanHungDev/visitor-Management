package com.visitor.management.registration.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

import com.visitor.management.gate.dto.VisitAttendanceResponse;

public record VisitRegistrationResponse(
        UUID id,
        String registrationCode,

        UUID soldierId,
        String soldierName,
        String soldierRank,

        UUID registrantVisitorId,
        String registrantName,

        String registrationChannel,

        LocalDate visitDate,
        LocalTime expectedArrivalTime,
        LocalTime expectedDepartureTime,

        String purpose,
        String notes,

        String status,

        String qrToken,

        // Lịch sử tiếp nhận hồ sơ
        UUID reviewedByUserId,
        Instant reviewedAt,

        // Lịch sử trả hồ sơ
        UUID returnedByUserId,
        Instant returnedAt,
        String returnReason,

        // Lịch sử xác minh hồ sơ
        UUID verifiedByUserId,
        Instant verifiedAt,
        String verificationNotes,

        // Lịch sử phê duyệt
        UUID approvedByUserId,
        Instant approvedAt,
        String approvalNotes,

        // Lịch sử từ chối
        UUID rejectedByUserId,
        Instant rejectedAt,
        String rejectionReason,

        List<RegistrationParticipantResponse> participants,

        Instant createdAt,
        Instant updatedAt,

        // Đơn vị trực tiếp của quân nhân
        String soldierUnitName,

        // Đường dẫn đầy đủ từ đơn vị cấp cao nhất đến đơn vị trực tiếp
        String soldierUnitFullPath,

        // Dữ liệu điểm danh dành cho Coordinator
        List<VisitAttendanceResponse> attendances) {
}