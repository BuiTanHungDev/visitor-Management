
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

        private static final String STATUS_SUBMITTED = "SUBMITTED";
        private static final String STATUS_ACTIVE = "ACTIVE";

        private final VisitRegistrationRepository visitRegistrationRepository;

        /**
         * Xác minh QR đăng ký thăm khách tại cổng.
         */
        public VerifyQrResponse verifyQr(String qrToken) {

                // 1. Kiểm tra token.
                VisitRegistration registration = visitRegistrationRepository
                                .findByQrToken(qrToken)
                                .orElse(null);

                if (registration == null) {
                        return invalidResponse(
                                        "Mã QR không tồn tại hoặc không hợp lệ.");
                }

                // 2. Chỉ chấp nhận đăng ký đã gửi thành công.
                if (!STATUS_SUBMITTED.equals(registration.getStatus())) {
                        return toResponse(
                                        registration,
                                        false,
                                        "Lượt đăng ký chưa được gửi hoặc đã bị hủy.");
                }

                // 3. Kiểm tra ngày thăm.
                // 3. Kiểm tra ngày và giờ tiếp nhận theo múi giờ Việt Nam.
                ZoneId vietnamZone = ZoneId.of("Asia/Ho_Chi_Minh");

                ZonedDateTime now = ZonedDateTime.now(vietnamZone);

                LocalDate today = now.toLocalDate();
                LocalTime currentTime = now.toLocalTime();

                LocalDate visitDate = registration.getVisitDate();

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

                // Kiểm tra thông tin khung giờ.
                LocalTime arrivalTime = registration.getExpectedArrivalTime();
                LocalTime departureTime = registration.getExpectedDepartureTime();

                if (arrivalTime == null || departureTime == null) {
                        return toResponse(
                                        registration,
                                        false,
                                        "Đăng ký chưa có đầy đủ thông tin khung giờ tiếp nhận.");
                }

                // Chưa đến giờ tiếp nhận.
                if (currentTime.isBefore(arrivalTime)) {
                        return toResponse(
                                        registration,
                                        false,
                                        "Chưa đến giờ tiếp nhận. Thời gian tiếp nhận từ "
                                                        + arrivalTime + " đến " + departureTime + ".");
                }

                // Đã quá giờ tiếp nhận.
                if (currentTime.isAfter(departureTime)) {
                        return toResponse(
                                        registration,
                                        false,
                                        "Đã quá giờ tiếp nhận. Khung giờ đăng ký kết thúc lúc "
                                                        + departureTime + ".");
                }

                // 4. Kiểm tra quân nhân còn hoạt động.
                if (!STATUS_ACTIVE.equals(
                                registration.getSoldier().getStatus())) {

                        return toResponse(
                                        registration,
                                        false,
                                        "Quân nhân hiện không còn hoạt động.");
                }

                // 5. Lấy danh sách người tham gia còn hoạt động.
                List<RegistrationParticipant> activeParticipants = registration.getParticipants()
                                .stream()
                                .filter(participant -> STATUS_ACTIVE.equals(
                                                participant.getStatus()))
                                .toList();

                if (activeParticipants.isEmpty()) {
                        return toResponse(
                                        registration,
                                        false,
                                        "Lượt đăng ký không có người tham gia hợp lệ.");
                }

                // 6. Kiểm tra hồ sơ người đại diện.
                // Người đi cùng không có Visitor nên visitor có thể null.
                boolean hasInvalidParticipant = activeParticipants.stream()
                                .anyMatch(this::hasInvalidVisitor);

                if (hasInvalidParticipant) {
                        return toResponse(
                                        registration,
                                        false,
                                        "Hồ sơ người đại diện không còn hoạt động hoặc không hợp lệ.");
                }

                // 7. QR hợp lệ.
                return toResponse(
                                registration,
                                true,
                                "Lượt đăng ký hợp lệ. Có thể tiếp tục kiểm tra tại cổng.");
        }

        /**
         * Kiểm tra hồ sơ Visitor của participant.
         *
         * Người đại diện bắt buộc phải có Visitor.
         * Người đi cùng có thể không có Visitor.
         */
        private boolean hasInvalidVisitor(
                        RegistrationParticipant participant) {

                Visitor visitor = participant.getVisitor();

                // Người đại diện bắt buộc phải liên kết với hồ sơ Visitor.
                if (Boolean.TRUE.equals(participant.getRepresentative())
                                && visitor == null) {
                        return true;
                }

                // Người đi cùng không có Visitor là hợp lệ.
                if (visitor == null) {
                        return false;
                }

                // Nếu có Visitor thì phải còn hoạt động.
                return !STATUS_ACTIVE.equals(visitor.getStatus());
        }

        /**
         * Response khi QR không tồn tại.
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
                                List.of());
        }

        /**
         * Chuyển thông tin đăng ký sang VerifyQrResponse.
         */
        private VerifyQrResponse toResponse(
                        VisitRegistration registration,
                        boolean valid,
                        String message) {

                List<RegistrationParticipantResponse> participants = registration.getParticipants()
                                .stream()
                                .filter(participant -> STATUS_ACTIVE.equals(
                                                participant.getStatus()))
                                .map(this::toParticipantResponse)
                                .toList();

                return new VerifyQrResponse(
                                valid,
                                message,
                                registration.getRegistrationCode(),
                                registration.getVisitDate(),
                                registration.getExpectedArrivalTime(),
                                registration.getExpectedDepartureTime(),
                                registration.getSoldier().getFullName(),
                                registration.getSoldier().getRankName(),
                                registration.getRegistrantVisitor().getFullName(),
                                participants);
        }

        /**
         * Chuyển thông tin participant sang Response DTO.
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
                                participant.getNotes());
        }
}
