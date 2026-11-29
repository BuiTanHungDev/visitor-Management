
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
import java.util.UUID;
import java.util.ArrayList;
import java.util.List;
import java.util.Collection;

@Service
@RequiredArgsConstructor
public class VisitAttendanceService {

    private static final ZoneId VIETNAM_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private final VisitAttendanceRepository attendanceRepository;

    private final VisitRegistrationRepository registrationRepository;

    private final RegistrationParticipantRepository participantRepository;

    private final CurrentUserService currentUserService;

    /**
     * Ghi nhận một người thân thực tế đến cổng.
     */
    @Transactional
    public AttendanceResponse checkIn(
            UUID registrationId,
            CheckInRequest request) {

        // 1. Tìm lượt đăng ký.
        VisitRegistration registration = registrationRepository
                .findById(registrationId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Không tìm thấy lượt đăng ký."));

        // 2. Chỉ tiếp nhận lượt đã gửi đăng ký thành công.
        if (!"SUBMITTED".equals(registration.getStatus())) {
            throw new IllegalStateException(
                    "Lượt đăng ký chưa được gửi hoặc không còn hợp lệ.");
        }

        // 3. Kiểm tra ngày thăm.
        LocalDate today = LocalDate.now(VIETNAM_ZONE);

        if (registration.getVisitDate() == null
                || !registration.getVisitDate().equals(today)) {
            throw new IllegalStateException(
                    "Không thể điểm danh ngoài ngày đăng ký thăm.");
        }

        // 4. Kiểm tra khung giờ tiếp nhận.
        LocalTime currentTime = LocalTime.now(VIETNAM_ZONE);

        LocalTime arrivalTime = registration.getExpectedArrivalTime();
        LocalTime departureTime = registration.getExpectedDepartureTime();

        if (arrivalTime == null || departureTime == null) {
            throw new IllegalStateException(
                    "Lượt đăng ký chưa có khung giờ tiếp nhận hợp lệ.");
        }

        if (currentTime.isBefore(arrivalTime)
                || currentTime.isAfter(departureTime)) {
            throw new IllegalStateException(
                    "Thời điểm hiện tại nằm ngoài khung giờ tiếp nhận.");
        }

        // 5. Tìm người tham gia.
        RegistrationParticipant participant = participantRepository
                .findById(request.getParticipantId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Không tìm thấy người tham gia đăng ký."));

        // 6. Đảm bảo người tham gia thuộc đúng lượt đăng ký.
        if (participant.getRegistration() == null
                || !registrationId.equals(
                        participant.getRegistration().getId())) {
            throw new IllegalArgumentException(
                    "Người tham gia không thuộc lượt đăng ký này.");
        }

        // 7. Kiểm tra trạng thái người tham gia.
        if (!"ACTIVE".equals(participant.getStatus())) {
            throw new IllegalStateException(
                    "Người tham gia không còn hiệu lực.");
        }

        // 8. Ngăn điểm danh trùng.
        if (attendanceRepository.existsByParticipant_Id(
                participant.getId())) {
            throw new IllegalStateException(
                    "Người này đã được ghi nhận đến cổng trước đó.");
        }

        // 9. Lấy cán bộ đang đăng nhập.
        User currentUser = currentUserService.getCurrentUser();

        // 10. Tạo bản ghi điểm danh.
        OffsetDateTime checkedInAt = OffsetDateTime.now(VIETNAM_ZONE);

        VisitAttendance attendance = new VisitAttendance();

        attendance.setRegistration(registration);
        attendance.setParticipant(participant);
        attendance.setStatus("CHECKED_IN");
        attendance.setCheckedInAt(checkedInAt);
        attendance.setCheckedInBy(currentUser);
        attendance.setNotes(request.getNotes());

        VisitAttendance savedAttendance = attendanceRepository.save(attendance);

        // 11. Trả kết quả.

        AttendanceResponse response = new AttendanceResponse();

        response.setAttendanceId(savedAttendance.getId());
        response.setRegistrationId(registration.getId());
        response.setParticipantId(participant.getId());
        response.setParticipantName(participant.getFullName());
        response.setRepresentative(participant.getRepresentative());

        response.setStatus(savedAttendance.getStatus());

        response.setCheckedInAt(savedAttendance.getCheckedInAt());
        response.setCheckedInBy(currentUser.getId());
        response.setCheckedInByName(null);

        response.setUnitExitConfirmedAt(null);
        response.setUnitExitConfirmedBy(null);
        response.setUnitExitConfirmedByName(null);

        response.setGateExitConfirmedAt(null);
        response.setGateExitConfirmedBy(null);
        response.setGateExitConfirmedByName(null);

        response.setNotes(savedAttendance.getNotes());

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

        Collection<RegistrationParticipant> participants = registration.getParticipants();

        List<AttendanceResponse> responses = new ArrayList<>();

        for (RegistrationParticipant participant : participants) {

            if (!"ACTIVE".equals(participant.getStatus())) {
                continue;
            }

            VisitAttendance attendance = attendanceRepository
                    .findByParticipant_Id(participant.getId())
                    .orElse(null);

            AttendanceResponse response = new AttendanceResponse();

            response.setRegistrationId(registration.getId());
            response.setParticipantId(participant.getId());
            response.setParticipantName(participant.getFullName());
            response.setRepresentative(participant.getRepresentative());

            if (attendance == null) {
                // Người này chưa được ghi nhận đến cổng.
                response.setStatus("NOT_ARRIVED");
            } else {
                // Người này đã có bản ghi điểm danh.
                response.setAttendanceId(attendance.getId());
                response.setStatus(attendance.getStatus());

                response.setCheckedInAt(attendance.getCheckedInAt());
                response.setCheckedInBy(
                        attendance.getCheckedInBy().getId());
                response.setCheckedInByName(
                        attendance.getCheckedInBy().getFullName());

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
            }

            responses.add(response);
        }

        return responses;
    }

}
