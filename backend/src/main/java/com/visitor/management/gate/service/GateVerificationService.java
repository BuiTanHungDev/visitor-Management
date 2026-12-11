package com.visitor.management.gate.service;

import com.visitor.management.gate.dto.VerifyQrResponse;
import com.visitor.management.gate.entity.VisitAttendance;
import com.visitor.management.gate.repository.VisitAttendanceRepository;
import com.visitor.management.registration.dto.RegistrationParticipantResponse;
import com.visitor.management.registration.entity.RegistrationParticipant;
import com.visitor.management.registration.entity.VisitRegistration;
import com.visitor.management.registration.repository.VisitRegistrationRepository;
import com.visitor.management.visitor.entity.Visitor;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class GateVerificationService {

    private static final String STATUS_APPROVED = "APPROVED";
    private static final String STATUS_ACTIVE = "ACTIVE";
    private static final String STATUS_CHECKED_IN = "CHECKED_IN";
    private static final String STATUS_COMPLETED = "COMPLETED";

    private static final ZoneId VIETNAM_ZONE =
            ZoneId.of("Asia/Ho_Chi_Minh");

    private final VisitRegistrationRepository visitRegistrationRepository;
    private final VisitAttendanceRepository attendanceRepository;

    /**
     * Xác minh QR đăng ký thăm khách tại cổng chính.
     *
     * QR hết hạn vẫn có thể được sử dụng để Checkout
     * nếu toàn bộ người tham gia ACTIVE đã Check-in
     * và chưa Checkout.
     */
    public VerifyQrResponse verifyQr(String qrToken) {

        // 1. Kiểm tra mã QR.
        if (qrToken == null || qrToken.isBlank()) {
            return invalidResponse(
                    "Mã QR không được để trống.");
        }

        VisitRegistration registration = visitRegistrationRepository
                .findByQrToken(qrToken.trim())
                .orElse(null);

        if (registration == null) {
            return invalidResponse(
                    "Mã QR không tồn tại hoặc không hợp lệ.");
        }

        // 2. Chỉ chấp nhận đăng ký đã được phê duyệt.
        if (!STATUS_APPROVED.equals(registration.getStatus())) {
            return toResponse(
                    registration,
                    false,
                    false,
                    false,
                    "Lượt đăng ký chưa được phê duyệt hoặc không còn hợp lệ.");
        }

        // 3. Kiểm tra ngày thăm.
        ZonedDateTime now = ZonedDateTime.now(VIETNAM_ZONE);

        LocalDate today = now.toLocalDate();
        LocalTime currentTime = now.toLocalTime();

        LocalDate visitDate = registration.getVisitDate();

        if (visitDate == null) {
            return toResponse(
                    registration,
                    false,
                    false,
                    false,
                    "Đăng ký chưa có ngày thăm hợp lệ.");
        }

        // Không cho phép sử dụng QR trước ngày thăm.
        if (visitDate.isAfter(today)) {
            return toResponse(
                    registration,
                    false,
                    false,
                    false,
                    "Chưa đến ngày thăm.");
        }

        // 4. Kiểm tra khung giờ.
        LocalTime arrivalTime =
                registration.getExpectedArrivalTime();

        LocalTime departureTime =
                registration.getExpectedDepartureTime();

        if (arrivalTime == null || departureTime == null) {
            return toResponse(
                    registration,
                    false,
                    false,
                    false,
                    "Đăng ký chưa có đầy đủ thông tin khung giờ tiếp nhận.");
        }

        // Chưa đến giờ tiếp nhận thì không cho sử dụng QR.
        // Trường hợp này không phải QR hết hạn.
        if (visitDate.equals(today)
                && currentTime.isBefore(arrivalTime)) {

            return toResponse(
                    registration,
                    false,
                    false,
                    false,
                    "Chưa đến giờ tiếp nhận. Thời gian tiếp nhận từ "
                            + arrivalTime + " đến " + departureTime + ".");
        }

        // QR hết hạn nếu đã qua ngày thăm hoặc quá giờ rời dự kiến.
        boolean expired = visitDate.isBefore(today)
                || (visitDate.equals(today)
                    && currentTime.isAfter(departureTime));

        // 5. Kiểm tra quân nhân còn hoạt động.
        if (registration.getSoldier() == null
                || !STATUS_ACTIVE.equals(
                        registration.getSoldier().getStatus())) {

            return toResponse(
                    registration,
                    false,
                    false,
                    false,
                    "Quân nhân hiện không còn hoạt động.");
        }

        // 6. Lấy danh sách người tham gia còn hoạt động.
        List<RegistrationParticipant> activeParticipants =
                registration.getParticipants()
                        .stream()
                        .filter(participant ->
                                STATUS_ACTIVE.equals(participant.getStatus()))
                        .toList();

        if (activeParticipants.isEmpty()) {
            return toResponse(
                    registration,
                    false,
                    false,
                    false,
                    "Lượt đăng ký không có người tham gia hợp lệ.");
        }

        // 7. Kiểm tra hồ sơ người đại diện và người đi cùng.
        boolean hasInvalidParticipant = activeParticipants
                .stream()
                .anyMatch(this::hasInvalidVisitor);

        if (hasInvalidParticipant) {
            return toResponse(
                    registration,
                    false,
                    false,
                    false,
                    "Hồ sơ người đại diện không còn hoạt động hoặc không hợp lệ.");
        }

        // 8. Đọc trạng thái điểm danh hiện tại.
        List<VisitAttendance> attendances = attendanceRepository
                .findByRegistration_IdOrderByCheckedInAtAsc(
                        registration.getId());

        Map<UUID, VisitAttendance> attendanceMap = new HashMap<>();

        for (VisitAttendance attendance : attendances) {
            attendanceMap.put(
                    attendance.getParticipant().getId(),
                    attendance);
        }

        boolean allCheckedIn = activeParticipants.stream()
                .allMatch(participant -> {
                    VisitAttendance attendance =
                            attendanceMap.get(participant.getId());

                    return attendance != null
                            && STATUS_CHECKED_IN.equals(
                                    attendance.getStatus());
                });

        boolean allCompleted = activeParticipants.stream()
                .allMatch(participant -> {
                    VisitAttendance attendance =
                            attendanceMap.get(participant.getId());

                    return attendance != null
                            && STATUS_COMPLETED.equals(
                                    attendance.getStatus());
                });

        // 9. QR đã hết hạn.
        if (expired) {

            // Toàn bộ nhóm đã Checkout.
            if (allCompleted) {
                return toResponse(
                        registration,
                        true,
                        false,
                        true,
                        "Toàn bộ thân nhân đã Checkout hoàn tất. "
                                + "Không cần thực hiện thêm thao tác.");
            }

            // Toàn bộ nhóm đã Check-in nhưng chưa Checkout.
            if (allCheckedIn) {
                return toResponse(
                        registration,
                        true,
                        true,
                        false,
                        "QR đã hết hạn tiếp nhận, nhưng toàn bộ thân nhân "
                                + "đã Check-in và chưa Checkout. "
                                + "Chỉ được phép Checkout cả nhóm.");
            }

            // Chưa Check-in hoặc trạng thái điểm danh không đồng nhất.
            return toResponse(
                    registration,
                    false,
                    false,
                    false,
                    "QR đã hết hạn. Không thể Check-in hoặc Checkout "
                            + "do trạng thái điểm danh của nhóm chưa đáp ứng "
                            + "điều kiện Checkout toàn nhóm.");
        }

        // 10. QR còn hạn, nhưng toàn bộ nhóm đã hoàn tất.
        if (allCompleted) {
            return toResponse(
                    registration,
                    true,
                    false,
                    true,
                    "Toàn bộ thân nhân đã Checkout hoàn tất.");
        }

        // 11. QR còn hạn và có thể tiếp tục quy trình bình thường.
        return toResponse(
                registration,
                true,
                false,
                false,
                "Lượt đăng ký hợp lệ. Có thể tiếp tục kiểm tra tại cổng.");
    }

    /**
     * Kiểm tra hồ sơ Visitor của participant.
     *
     * Người đại diện bắt buộc phải có Visitor.
     * Người đi cùng có thể không có tài khoản.
     */
    private boolean hasInvalidVisitor(
            RegistrationParticipant participant) {

        Visitor visitor = participant.getVisitor();

        if (Boolean.TRUE.equals(participant.getRepresentative())
                && visitor == null) {
            return true;
        }

        if (visitor == null) {
            return false;
        }

        return !STATUS_ACTIVE.equals(visitor.getStatus());
    }

    /**
     * Response khi QR không tồn tại hoặc không hợp lệ.
     */
    private VerifyQrResponse invalidResponse(String message) {

        return new VerifyQrResponse(
                false,
                false,
                false,
                message,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                List.of()
        );
    }

    /**
     * Chuyển thông tin đăng ký sang VerifyQrResponse.
     */
    private VerifyQrResponse toResponse(
            VisitRegistration registration,
            boolean valid,
            boolean checkoutOnly,
            boolean completed,
            String message) {

        List<RegistrationParticipantResponse> participants =
                registration.getParticipants()
                        .stream()
                        .filter(participant ->
                                STATUS_ACTIVE.equals(participant.getStatus()))
                        .map(this::toParticipantResponse)
                        .toList();

        return new VerifyQrResponse(
                valid,
                checkoutOnly,
                completed,
                message,
                registration.getId(),
                registration.getRegistrationCode(),
                registration.getVisitDate(),
                registration.getExpectedArrivalTime(),
                registration.getExpectedDepartureTime(),
                registration.getSoldier() != null
                        ? registration.getSoldier().getFullName()
                        : null,
                registration.getSoldier() != null
                        ? registration.getSoldier().getRankName()
                        : null,
                registration.getRegistrantVisitor() != null
                        ? registration.getRegistrantVisitor().getFullName()
                        : null,
                participants
        );
    }

    /**
     * Chuyển participant sang response DTO.
     *
     * Sử dụng dữ liệu snapshot đã lưu trong registration_participants.
     */
    private RegistrationParticipantResponse toParticipantResponse(
            RegistrationParticipant participant) {

        Visitor visitor = participant.getVisitor();

        UUID visitorId = visitor != null
                ? visitor.getId()
                : null;

        String fullName = participant.getFullName();

        if ((fullName == null || fullName.isBlank())
                && visitor != null) {
            fullName = visitor.getFullName();
        }

        String phone = participant.getPhone();

        if ((phone == null || phone.isBlank())
                && visitor != null) {
            phone = visitor.getPhone();
        }

        return new RegistrationParticipantResponse(
                participant.getId(),
                visitorId,
                fullName,
                participant.getDateOfBirth(),
                participant.getIdentityDocumentType(),
                participant.getIdentityDocumentNumber(),
                participant.getRelationshipType(),
                phone,
                participant.getRepresentative(),
                participant.getStatus(),
                participant.getNotes()
        );
    }
}