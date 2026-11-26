
package com.visitor.management.registration.service;

import com.visitor.management.registration.dto.RegistrationParticipantResponse;
import com.visitor.management.registration.dto.VerifyQrResponse;
import com.visitor.management.registration.entity.RegistrationParticipant;
import com.visitor.management.registration.entity.VisitRegistration;
import com.visitor.management.registration.repository.VisitRegistrationRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Objects;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class GateVerificationService {

    private static final String STATUS_SUBMITTED = "SUBMITTED";
    private static final String STATUS_ACTIVE = "ACTIVE";

    private final VisitRegistrationRepository visitRegistrationRepository;

    public VerifyQrResponse verifyQr(String qrToken) {

        // 1. Kiểm tra token có tồn tại không.
        VisitRegistration registration = visitRegistrationRepository
                .findByQrToken(qrToken)
                .orElse(null);

        if (registration == null) {
            return invalidResponse("Mã QR không tồn tại hoặc không hợp lệ.");
        }

        // 2. Chỉ chấp nhận đăng ký đã gửi thành công.
        if (!STATUS_SUBMITTED.equals(registration.getStatus())) {
            return toResponse(
                    registration,
                    false,
                    "Lượt đăng ký chưa được gửi hoặc đã bị hủy."
            );
        }

        // 3. Kiểm tra ngày thăm.
        LocalDate today = LocalDate.now();
        LocalDate visitDate = registration.getVisitDate();

        if (visitDate.isAfter(today)) {
            return toResponse(
                    registration,
                    false,
                    "Chưa đến ngày thăm."
            );
        }

        if (visitDate.isBefore(today)) {
            return toResponse(
                    registration,
                    false,
                    "Lượt đăng ký đã quá ngày thăm."
            );
        }

        // 4. Kiểm tra quân nhân còn hoạt động.
        if (!STATUS_ACTIVE.equals(registration.getSoldier().getStatus())) {
            return toResponse(
                    registration,
                    false,
                    "Quân nhân hiện không còn hoạt động."
            );
        }

        // 5. Lấy danh sách người tham gia còn hoạt động.
        List<RegistrationParticipant> activeParticipants = registration
                .getParticipants()
                .stream()
                .filter(participant ->
                        STATUS_ACTIVE.equals(participant.getStatus()))
                .toList();

        if (activeParticipants.isEmpty()) {
            return toResponse(
                    registration,
                    false,
                    "Lượt đăng ký không có người tham gia hợp lệ."
            );
        }

        // 6. Kiểm tra hồ sơ thân nhân của từng người tham gia.
        boolean hasInactiveVisitor = activeParticipants.stream()
                .anyMatch(participant ->
                        !STATUS_ACTIVE.equals(
                                participant.getVisitor().getStatus()));

        if (hasInactiveVisitor) {
            return toResponse(
                    registration,
                    false,
                    "Có người tham gia không còn hoạt động."
            );
        }

        // 7. QR hợp lệ.
        return toResponse(
                registration,
                true,
                "Lượt đăng ký hợp lệ. Có thể tiếp tục kiểm tra tại cổng."
        );
    }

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
                List.of()
        );
    }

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

    private RegistrationParticipantResponse toParticipantResponse(
            RegistrationParticipant participant) {

        return new RegistrationParticipantResponse(
                participant.getId(),
                participant.getVisitor().getId(),
                participant.getVisitor().getFullName(),
                participant.getVisitor().getPhone(),
                participant.getRepresentative(),
                participant.getStatus(),
                participant.getNotes()
        );
    }
}
