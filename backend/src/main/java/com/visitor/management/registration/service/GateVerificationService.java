
package com.visitor.management.registration.service;

import com.visitor.management.registration.dto.RegistrationParticipantResponse;
import com.visitor.management.registration.dto.VerifyQrResponse;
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
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class GateVerificationService {

    private static final String STATUS_APPROVED = "APPROVED";
    private static final String STATUS_ACTIVE = "ACTIVE";

    private static final ZoneId VIETNAM_ZONE =
            ZoneId.of("Asia/Ho_Chi_Minh");

    private final VisitRegistrationRepository visitRegistrationRepository;

    /**
     * Xác minh QR đăng ký thăm khách tại cổng chính.
     */
    public VerifyQrResponse verifyQr(String qrToken) {

        // 1. Kiểm tra mã QR.
        if (qrToken == null || qrToken.isBlank()) {
            return invalidResponse("Mã QR không được để trống.");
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
                    "Lượt đăng ký chưa được phê duyệt hoặc không còn hợp lệ.");
        }

        // 3. Kiểm tra ngày và giờ theo múi giờ Việt Nam.
        ZonedDateTime now = ZonedDateTime.now(VIETNAM_ZONE);

        LocalDate today = now.toLocalDate();
        LocalTime currentTime = now.toLocalTime();

        LocalDate visitDate = registration.getVisitDate();

        if (visitDate == null) {
            return toResponse(
                    registration,
                    false,
                    "Đăng ký chưa có ngày thăm hợp lệ.");
        }

        if (visitDate.isAfter(today)) {
            return toResponse(
                    registration,
                    false,
                    "Chưa đến ngày thăm.");
        }

        if (visitDate.isBefore(today)) {
            return toResponse(
                    registration,
                    false,
                    "Lượt đăng ký đã quá ngày thăm.");
        }

        // 4. Kiểm tra khung giờ tiếp nhận.
        LocalTime arrivalTime =
                registration.getExpectedArrivalTime();

        LocalTime departureTime =
                registration.getExpectedDepartureTime();

        if (arrivalTime == null || departureTime == null) {
            return toResponse(
                    registration,
                    false,
                    "Đăng ký chưa có đầy đủ thông tin khung giờ tiếp nhận.");
        }

        if (currentTime.isBefore(arrivalTime)) {
            return toResponse(
                    registration,
                    false,
                    "Chưa đến giờ tiếp nhận. Thời gian tiếp nhận từ "
                            + arrivalTime + " đến " + departureTime + ".");
        }

        if (currentTime.isAfter(departureTime)) {
            return toResponse(
                    registration,
                    false,
                    "Đã quá giờ tiếp nhận. Khung giờ đăng ký kết thúc lúc "
                            + departureTime + ".");
        }

        // 5. Kiểm tra quân nhân còn hoạt động.
        if (registration.getSoldier() == null
                || !STATUS_ACTIVE.equals(
                        registration.getSoldier().getStatus())) {

            return toResponse(
                    registration,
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
                    "Hồ sơ người đại diện không còn hoạt động hoặc không hợp lệ.");
        }

        // 8. QR hợp lệ.
        return toResponse(
                registration,
                true,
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
                message,
                registration.getId(),
                registration.getRegistrationCode(),
                registration.getVisitDate(),
                registration.getExpectedArrivalTime(),
                registration.getExpectedDepartureTime(),
                registration.getSoldier().getFullName(),
                registration.getSoldier().getRankName(),
                registration.getRegistrantVisitor().getFullName(),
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
