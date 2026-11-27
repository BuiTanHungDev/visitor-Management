
package com.visitor.management.registration.service;

import com.visitor.management.registration.dto.CreateVisitRegistrationRequest;
import com.visitor.management.registration.dto.RegistrationParticipantRequest;
import com.visitor.management.registration.dto.RegistrationParticipantResponse;
import com.visitor.management.registration.dto.VisitRegistrationResponse;

import com.visitor.management.registration.entity.RegistrationParticipant;
import com.visitor.management.registration.entity.VisitRegistration;

import com.visitor.management.registration.repository.VisitRegistrationRepository;

import com.visitor.management.soldier.entity.Soldier;
import com.visitor.management.soldier.repository.SoldierRepository;

import com.visitor.management.user.entity.User;

import com.visitor.management.visitor.entity.Visitor;
import com.visitor.management.visitor.repository.VisitorRepository;
import com.visitor.management.visitor.repository.VisitorSoldierRelationshipRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HashMap;
import java.util.Map;
import java.util.Iterator;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class VisitRegistrationService {

        private static final String CHANNEL_ONLINE = "ONLINE";
        private static final String STATUS_DRAFT = "DRAFT";
        private static final String STATUS_ACTIVE = "ACTIVE";

        private final VisitRegistrationRepository registrationRepository;
        private final SoldierRepository soldierRepository;
        private final VisitorRepository visitorRepository;
        private final VisitorSoldierRelationshipRepository relationshipRepository;
        private static final SecureRandom SECURE_RANDOM = new SecureRandom();

        private static final String STATUS_SUBMITTED = "SUBMITTED";

        /**
         * Tạo đăng ký thăm khách ở trạng thái DRAFT.
         */
        @Transactional
        public VisitRegistrationResponse createDraft(
                        CreateVisitRegistrationRequest request,
                        User currentUser) {

                // 1. Kiểm tra ngày thăm.
                if (request.getVisitDate().isBefore(LocalDate.now())) {
                        throw new IllegalArgumentException(
                                        "Ngày thăm không được ở trong quá khứ.");
                }

                // 2. Kiểm tra thời gian.
                if (!request.getExpectedDepartureTime()
                                .isAfter(request.getExpectedArrivalTime())) {

                        throw new IllegalArgumentException(
                                        "Giờ rời đi phải sau giờ đến.");
                }

                // 3. Tìm quân nhân.
                Soldier soldier = soldierRepository
                                .findById(request.getSoldierId())
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "Không tìm thấy quân nhân."));

                if (!STATUS_ACTIVE.equalsIgnoreCase(soldier.getStatus())) {
                        throw new IllegalArgumentException(
                                        "Quân nhân hiện không hoạt động.");
                }

                // 4. Tìm hồ sơ Visitor của tài khoản đang đăng nhập.
                Visitor registrant = visitorRepository
                                .findByUserId(currentUser.getId())
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "Tài khoản chưa có hồ sơ thân nhân."));

                if (!STATUS_ACTIVE.equalsIgnoreCase(registrant.getStatus())) {
                        throw new IllegalArgumentException(
                                        "Hồ sơ thân nhân hiện không hoạt động.");
                }

                // 5. Kiểm tra người đăng ký có quan hệ với quân nhân.
                validateRelationship(registrant.getId(), soldier.getId());

                // 6. Kiểm tra danh sách người tham gia.
                List<RegistrationParticipantRequest> participantRequests = request.getParticipants();

                if (participantRequests == null || participantRequests.isEmpty()) {
                        throw new IllegalArgumentException(
                                        "Đăng ký phải có ít nhất một người tham gia.");
                }

                Set<UUID> participantVisitorIds = new HashSet<>();

                int representativeCount = 0;
                boolean registrantIsRepresentative = false;

                for (RegistrationParticipantRequest participantRequest : participantRequests) {

                        UUID visitorId = participantRequest.getVisitorId();

                        // Không cho phép trùng người tham gia.
                        if (!participantVisitorIds.add(visitorId)) {
                                throw new IllegalArgumentException(
                                                "Danh sách người tham gia có thân nhân bị trùng.");
                        }

                        boolean representative = Boolean.TRUE.equals(participantRequest.getRepresentative());

                        if (representative) {
                                representativeCount++;

                                if (registrant.getId().equals(visitorId)) {
                                        registrantIsRepresentative = true;
                                }
                        }
                }

                // Chỉ có một người đại diện.
                if (representativeCount != 1) {
                        throw new IllegalArgumentException(
                                        "Mỗi đăng ký phải có chính xác một người đại diện.");
                }

                // Người đăng ký phải là người đại diện.
                if (!registrantIsRepresentative) {
                        throw new IllegalArgumentException(
                                        "Người đăng ký phải là người đại diện.");
                }

                // 7. Tạo lượt đăng ký.
                VisitRegistration registration = new VisitRegistration();

                registration.setRegistrationCode(generateRegistrationCode());
                registration.setSoldier(soldier);
                registration.setRegistrantVisitor(registrant);
                registration.setCreatedBy(currentUser);
                registration.setRegistrationChannel(CHANNEL_ONLINE);

                registration.setVisitDate(request.getVisitDate());
                registration.setExpectedArrivalTime(
                                request.getExpectedArrivalTime());
                registration.setExpectedDepartureTime(
                                request.getExpectedDepartureTime());

                registration.setPurpose(request.getPurpose());
                registration.setNotes(request.getNotes());

                registration.setStatus(STATUS_DRAFT);

                // 8. Thêm người tham gia.
                for (RegistrationParticipantRequest participantRequest : participantRequests) {

                        Visitor visitor = visitorRepository
                                        .findById(participantRequest.getVisitorId())
                                        .orElseThrow(() -> new IllegalArgumentException(
                                                        "Không tìm thấy thân nhân có ID: "
                                                                        + participantRequest.getVisitorId()));

                        if (!STATUS_ACTIVE.equalsIgnoreCase(visitor.getStatus())) {
                                throw new IllegalArgumentException(
                                                "Hồ sơ thân nhân "
                                                                + visitor.getFullName()
                                                                + " hiện không hoạt động.");
                        }

                        // Kiểm tra quan hệ với quân nhân.
                        validateRelationship(visitor.getId(), soldier.getId());

                        RegistrationParticipant participant = new RegistrationParticipant();

                        participant.setVisitor(visitor);
                        participant.setRepresentative(
                                        Boolean.TRUE.equals(
                                                        participantRequest.getRepresentative()));
                        participant.setStatus(STATUS_ACTIVE);
                        participant.setNotes(participantRequest.getNotes());

                        registration.addParticipant(participant);
                }

                // 9. Lưu đăng ký.
                VisitRegistration savedRegistration = registrationRepository.saveAndFlush(registration);

                return toResponse(savedRegistration);
        }

        /**
         * Kiểm tra quan hệ ACTIVE giữa thân nhân và quân nhân.
         */
        private void validateRelationship(
                        UUID visitorId,
                        UUID soldierId) {

                boolean exists = relationshipRepository
                                .existsByVisitor_IdAndSoldier_IdAndStatusAndSoldier_Status(
                                                visitorId,
                                                soldierId,
                                                STATUS_ACTIVE,
                                                STATUS_ACTIVE);

                if (!exists) {
                        throw new IllegalArgumentException(
                                        "Thân nhân không có quan hệ hợp lệ với quân nhân được chọn.");
                }
        }

        /**
         * Tạo mã đăng ký duy nhất.
         * Ví dụ: VR-550E8400E29B41D4A716446655440000
         */
        private String generateRegistrationCode() {
                return "VR-" + UUID.randomUUID()
                                .toString()
                                .replace("-", "")
                                .toUpperCase();
        }

        /**
         * Chuyển Entity sang Response DTO.
         */
        private VisitRegistrationResponse toResponse(
                        VisitRegistration registration) {

                List<RegistrationParticipantResponse> participants = registration.getParticipants()
                                .stream()
                                .map(this::toParticipantResponse)
                                .toList();

                Visitor registrant = registration.getRegistrantVisitor();
                Soldier soldier = registration.getSoldier();

                return new VisitRegistrationResponse(
                                registration.getId(),
                                registration.getRegistrationCode(),

                                soldier.getId(),
                                soldier.getFullName(),
                                soldier.getRankName(),

                                registrant.getId(),
                                registrant.getFullName(),

                                registration.getRegistrationChannel(),

                                registration.getVisitDate(),
                                registration.getExpectedArrivalTime(),
                                registration.getExpectedDepartureTime(),

                                registration.getPurpose(),
                                registration.getNotes(),

                                registration.getStatus(),
                                registration.getQrToken(),

                                participants,

                                registration.getCreatedAt(),
                                registration.getUpdatedAt());
        }

        private RegistrationParticipantResponse toParticipantResponse(
                        RegistrationParticipant participant) {

                Visitor visitor = participant.getVisitor();

                return new RegistrationParticipantResponse(
                                participant.getId(),
                                visitor.getId(),
                                visitor.getFullName(),
                                visitor.getPhone(),
                                participant.getRepresentative(),
                                participant.getStatus(),
                                participant.getNotes());
        }

        /**
         * Cập nhật thông tin đăng ký đang ở trạng thái DRAFT.
         */
        @Transactional
        public VisitRegistrationResponse updateDraft(
                        UUID registrationId,
                        CreateVisitRegistrationRequest request,
                        User currentUser) {

                // 1. Tìm hồ sơ thân nhân của tài khoản hiện tại.
                Visitor registrant = visitorRepository
                                .findByUserId(currentUser.getId())
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "Tài khoản chưa có hồ sơ thân nhân."));

                if (!STATUS_ACTIVE.equalsIgnoreCase(registrant.getStatus())) {
                        throw new IllegalArgumentException(
                                        "Hồ sơ thân nhân hiện không hoạt động.");
                }

                // 2. Chỉ cho phép chỉnh sửa đăng ký của chính mình.
                VisitRegistration registration = registrationRepository
                                .findByIdAndRegistrantVisitor_Id(
                                                registrationId,
                                                registrant.getId())
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "Không tìm thấy đăng ký."));

                // 3. Chỉ cho phép chỉnh sửa DRAFT.
                if (!STATUS_DRAFT.equalsIgnoreCase(registration.getStatus())) {
                        throw new IllegalArgumentException(
                                        "Chỉ có thể chỉnh sửa đăng ký ở trạng thái DRAFT.");
                }

                // 4. Kiểm tra ngày thăm.
                if (request.getVisitDate().isBefore(LocalDate.now())) {
                        throw new IllegalArgumentException(
                                        "Ngày thăm không được ở trong quá khứ.");
                }

                // 5. Kiểm tra thời gian.
                if (!request.getExpectedDepartureTime()
                                .isAfter(request.getExpectedArrivalTime())) {

                        throw new IllegalArgumentException(
                                        "Giờ rời đi phải sau giờ đến.");
                }

                // 6. Tìm và kiểm tra quân nhân mới được chọn.
                Soldier soldier = soldierRepository
                                .findById(request.getSoldierId())
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "Không tìm thấy quân nhân."));

                if (!STATUS_ACTIVE.equalsIgnoreCase(soldier.getStatus())) {
                        throw new IllegalArgumentException(
                                        "Quân nhân hiện không hoạt động.");
                }

                // 7. Kiểm tra quan hệ của người đăng ký với quân nhân.
                validateRelationship(registrant.getId(), soldier.getId());

                // 8. Kiểm tra danh sách người tham gia.
                List<RegistrationParticipantRequest> participantRequests = request.getParticipants();

                if (participantRequests == null || participantRequests.isEmpty()) {
                        throw new IllegalArgumentException(
                                        "Đăng ký phải có ít nhất một người tham gia.");
                }

                Set<UUID> participantVisitorIds = new HashSet<>();

                int representativeCount = 0;
                boolean registrantIsRepresentative = false;

                for (RegistrationParticipantRequest participantRequest : participantRequests) {

                        UUID visitorId = participantRequest.getVisitorId();

                        // Không cho phép trùng người tham gia.
                        if (!participantVisitorIds.add(visitorId)) {
                                throw new IllegalArgumentException(
                                                "Danh sách người tham gia có thân nhân bị trùng.");
                        }

                        boolean representative = Boolean.TRUE.equals(participantRequest.getRepresentative());

                        if (representative) {
                                representativeCount++;

                                if (registrant.getId().equals(visitorId)) {
                                        registrantIsRepresentative = true;
                                }
                        }
                }

                if (representativeCount != 1) {
                        throw new IllegalArgumentException(
                                        "Mỗi đăng ký phải có chính xác một người đại diện.");
                }

                if (!registrantIsRepresentative) {
                        throw new IllegalArgumentException(
                                        "Người đăng ký phải là người đại diện.");
                }

                // 9. Lưu danh sách người tham gia hiện tại theo visitorId.
                Map<UUID, RegistrationParticipant> existingParticipants = new HashMap<>();

                for (RegistrationParticipant participant : registration.getParticipants()) {
                        existingParticipants.put(
                                        participant.getVisitor().getId(),
                                        participant);
                }

                // 10. Xóa những người không còn được chọn.
                Iterator<RegistrationParticipant> iterator = registration.getParticipants().iterator();

                while (iterator.hasNext()) {
                        RegistrationParticipant participant = iterator.next();

                        UUID visitorId = participant.getVisitor().getId();

                        if (!participantVisitorIds.contains(visitorId)) {
                                iterator.remove();
                                participant.setRegistration(null);
                        }
                }

                // 11. Cập nhật hoặc thêm người tham gia.
                for (RegistrationParticipantRequest participantRequest : participantRequests) {

                        UUID visitorId = participantRequest.getVisitorId();

                        Visitor visitor = visitorRepository
                                        .findById(visitorId)
                                        .orElseThrow(() -> new IllegalArgumentException(
                                                        "Không tìm thấy thân nhân có ID: " + visitorId));

                        if (!STATUS_ACTIVE.equalsIgnoreCase(visitor.getStatus())) {
                                throw new IllegalArgumentException(
                                                "Hồ sơ thân nhân "
                                                                + visitor.getFullName()
                                                                + " hiện không hoạt động.");
                        }

                        validateRelationship(visitor.getId(), soldier.getId());

                        RegistrationParticipant existingParticipant = existingParticipants.get(visitorId);

                        if (existingParticipant != null) {
                                // Giữ nguyên participantId, chỉ cập nhật thông tin.
                                existingParticipant.setRepresentative(
                                                Boolean.TRUE.equals(
                                                                participantRequest.getRepresentative()));

                                existingParticipant.setStatus(STATUS_ACTIVE);
                                existingParticipant.setNotes(participantRequest.getNotes());

                        } else {
                                // Thêm người tham gia mới.
                                RegistrationParticipant newParticipant = new RegistrationParticipant();

                                newParticipant.setVisitor(visitor);
                                newParticipant.setRepresentative(
                                                Boolean.TRUE.equals(
                                                                participantRequest.getRepresentative()));

                                newParticipant.setStatus(STATUS_ACTIVE);
                                newParticipant.setNotes(participantRequest.getNotes());

                                registration.addParticipant(newParticipant);
                        }
                }

                // 12. Cập nhật thông tin chính của đăng ký.
                registration.setSoldier(soldier);
                registration.setVisitDate(request.getVisitDate());

                registration.setExpectedArrivalTime(
                                request.getExpectedArrivalTime());

                registration.setExpectedDepartureTime(
                                request.getExpectedDepartureTime());

                registration.setPurpose(request.getPurpose());
                registration.setNotes(request.getNotes());

                // Bản nháp chưa được cấp QR.
                registration.setQrToken(null);

                // Giữ nguyên registrationCode, registrant, createdBy và status.
                VisitRegistration savedRegistration = registrationRepository.saveAndFlush(registration);

                return toResponse(savedRegistration);
        }

        /**
         * Gửi đăng ký và cấp QR token.
         */
        @Transactional
        public VisitRegistrationResponse submit(
                        UUID registrationId,
                        User currentUser) {

                // 1. Tìm hồ sơ thân nhân của tài khoản hiện tại.
                Visitor registrant = visitorRepository
                                .findByUserId(currentUser.getId())
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "Tài khoản chưa có hồ sơ thân nhân."));

                // 2. Chỉ cho phép truy cập đăng ký của chính mình.
                VisitRegistration registration = registrationRepository
                                .findByIdAndRegistrantVisitor_Id(
                                                registrationId,
                                                registrant.getId())
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "Không tìm thấy đăng ký."));

                // 3. Chỉ cho phép gửi đăng ký DRAFT.
                if (!STATUS_DRAFT.equals(registration.getStatus())) {
                        throw new IllegalArgumentException(
                                        "Chỉ có thể gửi đăng ký ở trạng thái DRAFT.");
                }

                // 4. Kiểm tra lại quân nhân còn hoạt động.
                if (!STATUS_ACTIVE.equalsIgnoreCase(
                                registration.getSoldier().getStatus())) {

                        throw new IllegalArgumentException(
                                        "Quân nhân hiện không hoạt động.");
                }

                // 5. Kiểm tra lại quan hệ thân nhân - quân nhân.
                validateRelationship(
                                registrant.getId(),
                                registration.getSoldier().getId());

                // 6. Kiểm tra người tham gia còn hợp lệ.
                if (registration.getParticipants().isEmpty()) {
                        throw new IllegalArgumentException(
                                        "Đăng ký phải có ít nhất một người tham gia.");
                }

                for (RegistrationParticipant participant : registration.getParticipants()) {

                        if (!STATUS_ACTIVE.equalsIgnoreCase(
                                        participant.getStatus())) {
                                continue;
                        }

                        Visitor visitor = participant.getVisitor();

                        if (!STATUS_ACTIVE.equalsIgnoreCase(visitor.getStatus())) {
                                throw new IllegalArgumentException(
                                                "Hồ sơ người tham gia không còn hoạt động: "
                                                                + visitor.getFullName());
                        }

                        validateRelationship(
                                        visitor.getId(),
                                        registration.getSoldier().getId());
                }

                // 7. Kiểm tra có đúng một người đại diện ACTIVE.
                long representativeCount = registration.getParticipants()
                                .stream()
                                .filter(p -> STATUS_ACTIVE.equalsIgnoreCase(p.getStatus()))
                                .filter(p -> Boolean.TRUE.equals(p.getRepresentative()))
                                .count();

                if (representativeCount != 1) {
                        throw new IllegalArgumentException(
                                        "Đăng ký phải có chính xác một người đại diện.");
                }

                // 8. Sinh QR token duy nhất.
                String qrToken = generateQrToken();

                registration.setQrToken(qrToken);
                registration.setStatus(STATUS_SUBMITTED);

                VisitRegistration savedRegistration = registrationRepository.saveAndFlush(registration);

                return toResponse(savedRegistration);
        }

        /**
         * Sinh token ngẫu nhiên an toàn cho QR.
         */
        private String generateQrToken() {

                String token;

                do {
                        byte[] randomBytes = new byte[32];
                        SECURE_RANDOM.nextBytes(randomBytes);

                        token = Base64.getUrlEncoder()
                                        .withoutPadding()
                                        .encodeToString(randomBytes);

                } while (registrationRepository.existsByQrToken(token));

                return token;
        }

        /**
         * Lấy danh sách đăng ký của thân nhân đang đăng nhập.
         */
        @Transactional(readOnly = true)
        public List<VisitRegistrationResponse> getMyRegistrations(
                        User currentUser) {

                Visitor registrant = visitorRepository
                                .findByUserId(currentUser.getId())
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "Tài khoản chưa có hồ sơ thân nhân."));

                return registrationRepository
                                .findByRegistrantVisitor_IdOrderByCreatedAtDesc(
                                                registrant.getId())
                                .stream()
                                .map(this::toResponse)
                                .toList();
        }

        /**
         * Xem chi tiết một đăng ký của thân nhân đang đăng nhập.
         */
        @Transactional(readOnly = true)
        public VisitRegistrationResponse getMyRegistrationDetail(
                        UUID registrationId,
                        User currentUser) {

                Visitor registrant = visitorRepository
                                .findByUserId(currentUser.getId())
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "Tài khoản chưa có hồ sơ thân nhân."));

                VisitRegistration registration = registrationRepository
                                .findByIdAndRegistrantVisitor_Id(
                                                registrationId,
                                                registrant.getId())
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "Không tìm thấy đăng ký."));

                return toResponse(registration);
        }

}
