package com.visitor.management.gate.service;

import com.visitor.management.common.security.CurrentUserService;
import com.visitor.management.gate.dto.AttendanceResponse;
import com.visitor.management.gate.dto.CheckInRequest;
import com.visitor.management.gate.entity.VisitAttendance;
import com.visitor.management.gate.repository.VisitAttendanceRepository;
import com.visitor.management.notification.service.NotificationService;
import com.visitor.management.registration.entity.RegistrationParticipant;
import com.visitor.management.registration.entity.VisitRegistration;
import com.visitor.management.registration.repository.RegistrationParticipantRepository;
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
        private static final String STATUS_CHECKED_IN = "CHECKED_IN";
        private static final String STATUS_COMPLETED = "COMPLETED";

        private static final ZoneId VIETNAM_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

        private final VisitAttendanceRepository attendanceRepository;
        private final VisitRegistrationRepository registrationRepository;
        private final RegistrationParticipantRepository participantRepository;
        private final CurrentUserService currentUserService;
        private final NotificationService notificationService;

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

                validateApprovedRegistration(registration);

                LocalDate today = LocalDate.now(VIETNAM_ZONE);

                if (registration.getVisitDate() == null
                                || !registration.getVisitDate().equals(today)) {
                        throw new IllegalStateException(
                                        "Không thể điểm danh ngoài ngày đăng ký thăm.");
                }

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

                if (attendanceRepository.existsByParticipant_Id(
                                participant.getId())) {
                        throw new IllegalStateException(
                                        "Người này đã được ghi nhận đến cổng trước đó.");
                }

                User currentUser = currentUserService.getCurrentUser();

                VisitAttendance attendance = new VisitAttendance();

                attendance.setRegistration(registration);
                attendance.setParticipant(participant);
                attendance.setStatus(STATUS_CHECKED_IN);
                attendance.setCheckedInAt(
                                OffsetDateTime.now(VIETNAM_ZONE));
                attendance.setCheckedInBy(currentUser);
                attendance.setNotes(request.getNotes());

                VisitAttendance savedAttendance = attendanceRepository.save(attendance);

                return buildAttendanceResponse(savedAttendance);
        }

        /**
         * Checkout toàn bộ nhóm thân nhân trong một lượt đăng ký.
         *
         * Chỉ Checkout khi:
         * - Đăng ký đã APPROVED.
         * - Có người tham gia còn hiệu lực.
         * - Tất cả người tham gia còn hiệu lực đều đã CHECKED_IN.
         *
         * Nếu thiếu một người hoặc có người đã Checkout,
         * toàn bộ thao tác bị từ chối.
         */
        @Transactional
        public List<AttendanceResponse> checkoutRegistration(
                        UUID registrationId) {

                VisitRegistration registration = registrationRepository
                                .findById(registrationId)
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "Không tìm thấy lượt đăng ký."));

                validateApprovedRegistration(registration);

                // Lấy danh sách người tham gia còn hiệu lực.
                List<RegistrationParticipant> activeParticipants = registration.getParticipants()
                                .stream()
                                .filter(participant -> STATUS_ACTIVE.equals(participant.getStatus()))
                                .toList();

                if (activeParticipants.isEmpty()) {
                        throw new IllegalStateException(
                                        "Lượt đăng ký không có người tham gia còn hiệu lực.");
                }

                // Đọc và khóa các bản ghi điểm danh của lượt đăng ký.
                List<VisitAttendance> attendances = attendanceRepository.findByRegistrationIdForCheckout(
                                registrationId);

                Map<UUID, VisitAttendance> attendanceMap = new HashMap<>();

                for (VisitAttendance attendance : attendances) {
                        attendanceMap.put(
                                        attendance.getParticipant().getId(),
                                        attendance);
                }

                // Kiểm tra toàn bộ nhóm trước khi cập nhật bất kỳ bản ghi nào.
                for (RegistrationParticipant participant : activeParticipants) {

                        VisitAttendance attendance = attendanceMap.get(participant.getId());

                        if (attendance == null) {
                                throw new IllegalStateException(
                                                "Chưa thể Checkout: "
                                                                + participant.getFullName()
                                                                + " chưa được ghi nhận Check-in.");
                        }

                        if (!STATUS_CHECKED_IN.equals(attendance.getStatus())) {
                                throw new IllegalStateException(
                                                "Chưa thể Checkout toàn nhóm: "
                                                                + participant.getFullName()
                                                                + " không ở trạng thái CHECKED_IN.");
                        }
                }

                // Không chấp nhận bản ghi điểm danh ngoài danh sách người
                // tham gia còn hiệu lực của lượt đăng ký.
                if (attendances.size() != activeParticipants.size()) {
                        throw new IllegalStateException(
                                        "Dữ liệu điểm danh không khớp với danh sách người tham gia.");
                }

                User currentUser = currentUserService.getCurrentUser();

                OffsetDateTime checkoutAt = OffsetDateTime.now(VIETNAM_ZONE);

                // Tất cả người tham gia dùng chung thời điểm và cán bộ xác nhận.
                for (VisitAttendance attendance : attendances) {

                        attendance.setStatus(STATUS_COMPLETED);
                        attendance.setGateExitConfirmedAt(checkoutAt);
                        attendance.setGateExitConfirmedBy(currentUser);
                }

                // Lưu toàn bộ bản ghi trong cùng transaction.
                List<VisitAttendance> savedAttendances = attendanceRepository.saveAll(attendances);

                // Chỉ gửi một thông báo cho Trực ban phụ trách.
                notificationService.notifyRegistrationCheckedOut(
                                registration,
                                currentUser,
                                activeParticipants.size(),
                                checkoutAt);

                return savedAttendances.stream()
                                .map(this::buildAttendanceResponse)
                                .toList();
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

                // Xác nhận vào cổng
                response.setCheckedInAt(attendance.getCheckedInAt());

                if (attendance.getCheckedInBy() != null) {
                        response.setCheckedInBy(
                                        attendance.getCheckedInBy().getId());

                        response.setCheckedInByName(
                                        attendance.getCheckedInBy().getFullName());
                }

                // Xác nhận ra cổng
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

                Collection<RegistrationParticipant> participants = registration.getParticipants();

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

                        VisitAttendance attendance = attendanceMap.get(participant.getId());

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