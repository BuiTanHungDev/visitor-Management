
package com.visitor.management.registration.service;

import com.visitor.management.common.security.CurrentUserService;
import com.visitor.management.registration.dto.AttendanceResponse;
import com.visitor.management.registration.dto.CheckInRequest;
import com.visitor.management.registration.entity.RegistrationParticipant;
import com.visitor.management.registration.entity.VisitAttendance;
import com.visitor.management.registration.entity.VisitRegistration;
import com.visitor.management.registration.repository.RegistrationParticipantRepository;
import com.visitor.management.registration.repository.VisitAttendanceRepository;
import com.visitor.management.registration.repository.VisitRegistrationRepository;
import com.visitor.management.user.entity.User;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class VisitAttendanceService {

    private static final String STATUS_APPROVED = "APPROVED";
    private static final String STATUS_ACTIVE = "ACTIVE";

    private static final ZoneId VIETNAM_ZONE =
            ZoneId.of("Asia/Ho_Chi_Minh");

    private final VisitAttendanceRepository attendanceRepository;
    private final VisitRegistrationRepository registrationRepository;
    private final RegistrationParticipantRepository participantRepository;
    private final CurrentUserService currentUserService;

    /**
     * Kiểm tra đăng ký đã được phê duyệt.
     */
    private void validateApprovedRegistration(
            VisitRegistration registration) {

        if (!STATUS_APPROVED.equals(registration.getStatus())) {
            throw new IllegalStateException(
                    "Chỉ được điểm danh đối với lượt đăng ký đã được phê duyệt.");
        }
    }

    /**
     * Ghi nhận một người thân thực tế đến cổng.
     */
    @Transactional
    public AttendanceResponse checkIn(
            UUID registrationId,
            CheckInRequest request) {

        VisitRegistration registration = registrationRepository
                .findById(registrationId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Không tìm thấy lượt đăng ký."));

        // Chỉ đăng ký APPROVED mới được điểm danh.
        validateApprovedRegistration(registration);

        // Kiểm tra ngày thăm.
        LocalDate today = LocalDate.now(VIETNAM_ZONE);

        if (registration.getVisitDate() == null
                || !registration.getVisitDate().equals(today)) {
            throw new IllegalStateException(
                    "Không thể điểm danh ngoài ngày đăng ký thăm.");
        }

        // Kiểm tra khung giờ tiếp nhận.
        LocalTime currentTime = LocalTime.now(VIETNAM_ZONE);

        LocalTime arrivalTime =
                registration.getExpectedArrivalTime();

        LocalTime departureTime =
                registration.getExpectedDepartureTime();

        if (arrivalTime == null || departureTime == null) {
            throw new IllegalStateException(
                    "Lượt đăng ký chưa có khung giờ tiếp nhận hợp lệ.");
        }

        if (currentTime.isBefore(arrivalTime)
                || currentTime.isAfter(departureTime)) {
            throw new IllegalStateException(
                    "Thời điểm hiện tại nằm ngoài khung giờ tiếp nhận.");
        }

        // Kiểm tra người tham gia.
        RegistrationParticipant participant = participantRepository
                .findById(request.getParticipantId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Không tìm thấy người tham gia đăng ký."));

        if (participant.getRegistration() == null
                || !registrationId.equals(
                        participant.getRegistration().getId())) {
            throw new IllegalArgumentException(
                    "Người tham gia không thuộc lượt đăng ký này.");
        }

        if (!STATUS_ACTIVE.equals(participant.getStatus())) {
            throw new IllegalStateException(
                    "Người tham gia không còn hiệu lực.");
        }

        // Không cho phép điểm danh trùng.
        if (attendanceRepository.existsByParticipant_Id(
                participant.getId())) {
            throw new IllegalStateException(
                    "Người này đã được ghi nhận đến cổng trước đó.");
        }

        User currentUser = currentUserService.getCurrentUser();

        VisitAttendance attendance = new VisitAttendance();

        attendance.setRegistration(registration);
        attendance.setParticipant(participant);
        attendance.setStatus("CHECKED_IN");
        attendance.setCheckedInAt(
                OffsetDateTime.now(VIETNAM_ZONE));
        attendance.setCheckedInBy(currentUser);
        attendance.setNotes(request.getNotes());

        VisitAttendance savedAttendance =
                attendanceRepository.save(attendance);

        return buildAttendanceResponse(savedAttendance);
    }

    /**
     * Cán bộ cổng chính xác nhận thân nhân đã thực sự ra khỏi cổng.
     *
     * CHECKED_IN -> COMPLETED
     */
    @Transactional
    public AttendanceResponse confirmGateExit(UUID attendanceId) {

        VisitAttendance attendance = findAttendance(attendanceId);

        if (!"CHECKED_IN".equals(attendance.getStatus())) {
            throw new IllegalStateException(
                    "Chỉ được xác nhận ra cổng khi thân nhân đang ở trạng thái CHECKED_IN.");
        }

        User currentUser = currentUserService.getCurrentUser();

        attendance.setStatus("COMPLETED");
        attendance.setGateExitConfirmedAt(
                OffsetDateTime.now(VIETNAM_ZONE));
        attendance.setGateExitConfirmedBy(currentUser);

        VisitAttendance savedAttendance =
                attendanceRepository.save(attendance);

        return buildAttendanceResponse(savedAttendance);
    }

    /**
     * Tìm bản ghi điểm danh.
     */
    private VisitAttendance findAttendance(UUID attendanceId) {

        return attendanceRepository.findById(attendanceId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Không tìm thấy bản ghi điểm danh."));
    }

    /**
     * Chuyển entity sang AttendanceResponse.
     */
    private AttendanceResponse buildAttendanceResponse(
            VisitAttendance attendance) {

        AttendanceResponse response = new AttendanceResponse();

        response.setAttendanceId(attendance.getId());

        response.setRegistrationId(
                attendance.getRegistration().getId());

        response.setParticipantId(
                attendance.getParticipant().getId());

        response.setParticipantName(
                attendance.getParticipant().getFullName());

        response.setRepresentative(
                attendance.getParticipant().getRepresentative());

        response.setStatus(attendance.getStatus());

        response.setCheckedInAt(attendance.getCheckedInAt());

        if (attendance.getCheckedInBy() != null) {
            response.setCheckedInBy(
                    attendance.getCheckedInBy().getId());

            response.setCheckedInByName(
                    attendance.getCheckedInBy().getFullName());
        }

        // Giữ tương thích với dữ liệu xác nhận rời đơn vị cũ.
        response.setUnitExitConfirmedAt(
                attendance.getUnitExitConfirmedAt());

        if (attendance.getUnitExitConfirmedBy() != null) {
            response.setUnitExitConfirmedBy(
                    attendance.getUnitExitConfirmedBy().getId());

            response.setUnitExitConfirmedByName(
                    attendance.getUnitExitConfirmedBy().getFullName());
        }

        response.setGateExitConfirmedAt(
                attendance.getGateExitConfirmedAt());

        if (attendance.getGateExitConfirmedBy() != null) {
            response.setGateExitConfirmedBy(
                    attendance.getGateExitConfirmedBy().getId());

            response.setGateExitConfirmedByName(
                    attendance.getGateExitConfirmedBy().getFullName());
        }

        response.setNotes(attendance.getNotes());

        return response;
    }

    /**
     * Lấy danh sách điểm danh của tất cả người tham gia
     * trong một lượt đăng ký, bao gồm cả người chưa đến.
     */
    @Transactional(readOnly = true)
    public List<AttendanceResponse> getAttendanceByRegistration(
            UUID registrationId) {

        VisitRegistration registration = registrationRepository
                .findById(registrationId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Không tìm thấy lượt đăng ký."));

        validateApprovedRegistration(registration);

        Collection<RegistrationParticipant> participants =
                registration.getParticipants();

        List<VisitAttendance> attendances = attendanceRepository
                .findByRegistration_IdOrderByCheckedInAtAsc(registrationId);

        Map<UUID, VisitAttendance> attendanceMap = new HashMap<>();

        for (VisitAttendance attendance : attendances) {
            attendanceMap.put(
                    attendance.getParticipant().getId(),
                    attendance);
        }

        List<AttendanceResponse> responses = new ArrayList<>();

        for (RegistrationParticipant participant : participants) {

            if (!STATUS_ACTIVE.equals(participant.getStatus())) {
                continue;
            }

            VisitAttendance attendance =
                    attendanceMap.get(participant.getId());

            if (attendance == null) {
                AttendanceResponse response = new AttendanceResponse();

                response.setRegistrationId(registration.getId());
                response.setParticipantId(participant.getId());
                response.setParticipantName(participant.getFullName());
                response.setRepresentative(
                        participant.getRepresentative());
                response.setStatus("NOT_ARRIVED");

                responses.add(response);
            } else {
                responses.add(buildAttendanceResponse(attendance));
            }
        }

        return responses;
    }
}
