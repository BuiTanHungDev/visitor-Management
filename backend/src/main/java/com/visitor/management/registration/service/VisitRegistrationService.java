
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
import com.visitor.management.visitor.entity.VisitorSoldierRelationship;
import com.visitor.management.visitor.repository.VisitorRepository;
import com.visitor.management.visitor.repository.VisitorSoldierRelationshipRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDate;
import java.util.Base64;
import java.util.Iterator;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class VisitRegistrationService {

        private static final String CHANNEL_ONLINE = "ONLINE";

        private static final String STATUS_DRAFT = "DRAFT";
        private static final String STATUS_ACTIVE = "ACTIVE";
        private static final String STATUS_SUBMITTED = "SUBMITTED";

        private static final SecureRandom SECURE_RANDOM = new SecureRandom();

        private final VisitRegistrationRepository registrationRepository;
        private final SoldierRepository soldierRepository;
        private final VisitorRepository visitorRepository;
        private final VisitorSoldierRelationshipRepository relationshipRepository;

        /**
         * Tạo đăng ký thăm khách ở trạng thái DRAFT.
         *
         * Người đại diện được lấy tự động từ tài khoản đăng nhập.
         * Danh sách participants chỉ chứa những người đi cùng.
         */
        @Transactional
        public VisitRegistrationResponse createDraft(
                        CreateVisitRegistrationRequest request,
                        User currentUser) {

                validateVisitDateAndTime(request);

                // 1. Tìm quân nhân.
                Soldier soldier = findActiveSoldier(request.getSoldierId());

                // 2. Tìm hồ sơ thân nhân của tài khoản đăng nhập.
                Visitor registrant = findActiveRegistrant(currentUser);

                // 3. Lấy quan hệ giữa người đại diện và quân nhân.
                VisitorSoldierRelationship representativeRelationship = findActiveRelationship(registrant.getId(),
                                soldier.getId());

                // 4. Tạo đăng ký.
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

                // 5. Tự động thêm người đại diện.
                RegistrationParticipant representative = createRepresentativeParticipant(
                                registrant,
                                representativeRelationship);

                registration.addParticipant(representative);

                // 6. Thêm danh sách người đi cùng.
                addAccompanyingParticipants(
                                registration,
                                request.getParticipants());

                // 7. Lưu đăng ký.
                // DRAFT không được cấp QR.
                registration.setQrToken(null);

                VisitRegistration savedRegistration = registrationRepository.saveAndFlush(registration);

                return toResponse(savedRegistration);
        }

        /**
         * Kiểm tra ngày thăm và thời gian.
         */
        private void validateVisitDateAndTime(
                        CreateVisitRegistrationRequest request) {

                if (request.getVisitDate().isBefore(LocalDate.now())) {
                        throw new IllegalArgumentException(
                                        "Ngày thăm không được ở trong quá khứ.");
                }

                if (!request.getExpectedDepartureTime()
                                .isAfter(request.getExpectedArrivalTime())) {

                        throw new IllegalArgumentException(
                                        "Giờ rời đi phải sau giờ đến.");
                }
        }

        /**
         * Tìm quân nhân và kiểm tra trạng thái.
         */
        private Soldier findActiveSoldier(UUID soldierId) {

                Soldier soldier = soldierRepository
                                .findById(soldierId)
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "Không tìm thấy quân nhân."));

                if (!STATUS_ACTIVE.equalsIgnoreCase(soldier.getStatus())) {
                        throw new IllegalArgumentException(
                                        "Quân nhân hiện không hoạt động.");
                }

                return soldier;
        }

        /**
         * Tìm hồ sơ Visitor của tài khoản đăng nhập.
         */
        private Visitor findActiveRegistrant(User currentUser) {

                Visitor registrant = visitorRepository
                                .findByUserId(currentUser.getId())
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "Tài khoản chưa có hồ sơ thân nhân."));

                if (!STATUS_ACTIVE.equalsIgnoreCase(registrant.getStatus())) {
                        throw new IllegalArgumentException(
                                        "Hồ sơ thân nhân hiện không hoạt động.");
                }

                return registrant;
        }

        /**
         * Lấy quan hệ ACTIVE giữa thân nhân và quân nhân.
         */
        private VisitorSoldierRelationship findActiveRelationship(
                        UUID visitorId,
                        UUID soldierId) {

                return relationshipRepository
                                .findByVisitor_IdAndSoldier_IdAndStatusAndSoldier_Status(
                                                visitorId,
                                                soldierId,
                                                STATUS_ACTIVE,
                                                STATUS_ACTIVE)
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "Thân nhân không có quan hệ hợp lệ với quân nhân được chọn."));
        }

        /**
         * Tạo participant đại diện từ hồ sơ Visitor.
         */
        private RegistrationParticipant createRepresentativeParticipant(
                        Visitor registrant,
                        VisitorSoldierRelationship relationship) {

                RegistrationParticipant participant = new RegistrationParticipant();

                participant.setVisitor(registrant);

                participant.setFullName(registrant.getFullName());
                participant.setDateOfBirth(registrant.getDateOfBirth());
                participant.setIdentityDocumentType(
                                registrant.getIdentityDocumentType());
                participant.setIdentityDocumentNumber(
                                registrant.getIdentityDocumentNumber());

                participant.setRelationshipType(
                                relationship.getRelationshipType());

                participant.setPhone(registrant.getPhone());

                participant.setRepresentative(true);
                participant.setStatus(STATUS_ACTIVE);

                return participant;
        }

        /**
         * Thêm danh sách người đi cùng được nhập trực tiếp.
         *
         * Người đi cùng không cần tài khoản và không cần Visitor ID.
         */
        private void addAccompanyingParticipants(
                        VisitRegistration registration,
                        List<RegistrationParticipantRequest> participantRequests) {

                if (participantRequests == null || participantRequests.isEmpty()) {
                        return;
                }

                for (RegistrationParticipantRequest request : participantRequests) {
                        validateAccompanyingParticipant(request);

                        RegistrationParticipant participant = new RegistrationParticipant();

                        // Người đi cùng nhập trực tiếp, không liên kết Visitor.
                        participant.setVisitor(null);
                        participant.setFullName(request.getFullName().trim());
                        participant.setDateOfBirth(request.getDateOfBirth());
                        participant.setIdentityDocumentType(
                                        request.getIdentityDocumentType().trim());
                        participant.setIdentityDocumentNumber(
                                        request.getIdentityDocumentNumber().trim());
                        participant.setRelationshipType(
                                        request.getRelationshipType().trim());
                        participant.setPhone(normalizePhone(request.getPhone()));
                        participant.setRepresentative(false);
                        participant.setStatus(STATUS_ACTIVE);
                        participant.setNotes(
                                        request.getNotes() == null ? null : request.getNotes().trim());

                        registration.addParticipant(participant);
                }
        }

        /**
         * Kiểm tra dữ liệu người đi cùng nhập trực tiếp.
         */
        private void validateAccompanyingParticipant(
                        RegistrationParticipantRequest request) {

                if (request == null) {
                        throw new IllegalArgumentException(
                                        "Thông tin người đi cùng không hợp lệ.");
                }

                if (request.getFullName() == null || request.getFullName().isBlank()) {
                        throw new IllegalArgumentException(
                                        "Họ tên người đi cùng không được để trống.");
                }

                if (request.getDateOfBirth() == null
                                || request.getDateOfBirth().isAfter(LocalDate.now())) {
                        throw new IllegalArgumentException(
                                        "Ngày sinh người đi cùng không hợp lệ.");
                }

                if (request.getIdentityDocumentType() == null
                                || request.getIdentityDocumentType().isBlank()) {
                        throw new IllegalArgumentException(
                                        "Loại giấy tờ tùy thân không được để trống.");
                }

                if (request.getIdentityDocumentNumber() == null
                                || request.getIdentityDocumentNumber().isBlank()) {
                        throw new IllegalArgumentException(
                                        "Số giấy tờ tùy thân không được để trống.");
                }

                if (request.getRelationshipType() == null
                                || request.getRelationshipType().isBlank()) {
                        throw new IllegalArgumentException(
                                        "Mối quan hệ với quân nhân không được để trống.");
                }
        }

        /**
         * Chuẩn hóa số điện thoại.
         */
        private String normalizePhone(String phone) {

                if (phone == null || phone.isBlank()) {
                        return null;
                }

                return phone.trim();
        }

        /**
         * Tạo mã đăng ký duy nhất.
         *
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

        /**
         * Chuyển participant sang Response DTO.
         *
         * visitorId sẽ null đối với người đi cùng không có tài khoản.
         */
        private RegistrationParticipantResponse toParticipantResponse(
                        RegistrationParticipant participant) {

                Visitor visitor = participant.getVisitor();

                UUID visitorId = visitor != null
                                ? visitor.getId()
                                : null;

                String fullName = participant.getFullName();

                if ((fullName == null || fullName.isBlank()) && visitor != null) {
                        fullName = visitor.getFullName();
                }

                String phone = participant.getPhone();

                if ((phone == null || phone.isBlank()) && visitor != null) {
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

        /**
         * Cập nhật thông tin đăng ký đang ở trạng thái DRAFT.
         */
        @Transactional
        public VisitRegistrationResponse updateDraft(
                        UUID registrationId,
                        CreateVisitRegistrationRequest request,
                        User currentUser) {

                // 1. Tìm người đăng ký.
                Visitor registrant = findActiveRegistrant(currentUser);

                // 2. Tìm đăng ký của chính người đăng ký.
                VisitRegistration registration = registrationRepository
                                .findByIdAndRegistrantVisitor_Id(
                                                registrationId,
                                                registrant.getId())
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "Không tìm thấy đăng ký."));

                // 3. Chỉ cho phép cập nhật DRAFT.
                if (!STATUS_DRAFT.equalsIgnoreCase(registration.getStatus())) {
                        throw new IllegalArgumentException(
                                        "Chỉ có thể chỉnh sửa đăng ký ở trạng thái DRAFT.");
                }

                validateVisitDateAndTime(request);

                // 4. Kiểm tra quân nhân.
                Soldier soldier = findActiveSoldier(request.getSoldierId());

                // 5. Kiểm tra quan hệ người đại diện với quân nhân.
                VisitorSoldierRelationship representativeRelationship = findActiveRelationship(registrant.getId(),
                                soldier.getId());

                // 6. Giữ lại participant đại diện hiện có.
                // Xóa những participant cũ khác để thay bằng danh sách người đi cùng mới.
                RegistrationParticipant representative = null;

                Iterator<RegistrationParticipant> iterator = registration.getParticipants().iterator();

                while (iterator.hasNext()) {

                        RegistrationParticipant participant = iterator.next();

                        Visitor participantVisitor = participant.getVisitor();

                        boolean belongsToRegistrant = participantVisitor != null
                                        && registrant.getId().equals(
                                                        participantVisitor.getId());

                        if (belongsToRegistrant && representative == null) {

                                representative = participant;

                        } else {

                                iterator.remove();
                                participant.setRegistration(null);
                        }
                }

                // 7. Nếu chưa có participant đại diện thì tạo mới.
                if (representative == null) {

                        representative = new RegistrationParticipant();

                        registration.addParticipant(representative);
                }

                // Cập nhật snapshot người đại diện.
                updateRepresentativeParticipant(
                                representative,
                                registrant,
                                representativeRelationship);

                // 8. Thêm lại danh sách người đi cùng.
                addAccompanyingParticipants(
                                registration,
                                request.getParticipants());

                // 9. Cập nhật thông tin đăng ký.
                registration.setSoldier(soldier);

                registration.setVisitDate(request.getVisitDate());

                registration.setExpectedArrivalTime(
                                request.getExpectedArrivalTime());

                registration.setExpectedDepartureTime(
                                request.getExpectedDepartureTime());

                registration.setPurpose(request.getPurpose());
                registration.setNotes(request.getNotes());

                // Bản nháp tuyệt đối không có QR.
                registration.setQrToken(null);

                // Giữ nguyên registrationCode, registrant, createdBy và DRAFT.
                VisitRegistration savedRegistration = registrationRepository.saveAndFlush(registration);

                return toResponse(savedRegistration);
        }

        /**
         * Cập nhật thông tin participant đại diện.
         */
        private void updateRepresentativeParticipant(
                        RegistrationParticipant participant,
                        Visitor registrant,
                        VisitorSoldierRelationship relationship) {

                participant.setVisitor(registrant);

                participant.setFullName(registrant.getFullName());
                participant.setDateOfBirth(registrant.getDateOfBirth());

                participant.setIdentityDocumentType(
                                registrant.getIdentityDocumentType());

                participant.setIdentityDocumentNumber(
                                registrant.getIdentityDocumentNumber());

                participant.setRelationshipType(
                                relationship.getRelationshipType());

                participant.setPhone(registrant.getPhone());

                participant.setRepresentative(true);
                participant.setStatus(STATUS_ACTIVE);
        }

        /**
         * Gửi đăng ký và cấp QR token.
         */
        @Transactional
        public VisitRegistrationResponse submit(
                        UUID registrationId,
                        User currentUser) {

                // 1. Tìm người đăng ký.
                Visitor registrant = findActiveRegistrant(currentUser);

                // 2. Tìm đăng ký của chính người đăng ký.
                VisitRegistration registration = registrationRepository
                                .findByIdAndRegistrantVisitor_Id(
                                                registrationId,
                                                registrant.getId())
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "Không tìm thấy đăng ký."));

                // 3. Chỉ cho phép gửi DRAFT.
                if (!STATUS_DRAFT.equalsIgnoreCase(registration.getStatus())) {
                        throw new IllegalArgumentException(
                                        "Chỉ có thể gửi đăng ký ở trạng thái DRAFT.");
                }

                // 4. Kiểm tra lại quân nhân.
                Soldier soldier = registration.getSoldier();

                if (!STATUS_ACTIVE.equalsIgnoreCase(soldier.getStatus())) {
                        throw new IllegalArgumentException(
                                        "Quân nhân hiện không hoạt động.");
                }

                // 5. Kiểm tra lại quan hệ người đại diện.
                VisitorSoldierRelationship representativeRelationship = findActiveRelationship(
                                registrant.getId(),
                                soldier.getId());

                // 6. Kiểm tra danh sách participant.
                if (registration.getParticipants() == null
                                || registration.getParticipants().isEmpty()) {

                        throw new IllegalArgumentException(
                                        "Đăng ký phải có người đại diện.");
                }

                long representativeCount = 0;

                boolean registrantIsRepresentative = false;

                for (RegistrationParticipant participant : registration.getParticipants()) {

                        if (!STATUS_ACTIVE.equalsIgnoreCase(participant.getStatus())) {
                                continue;
                        }

                        if (Boolean.TRUE.equals(participant.getRepresentative())) {

                                representativeCount++;

                                Visitor participantVisitor = participant.getVisitor();

                                if (participantVisitor != null
                                                && registrant.getId().equals(
                                                                participantVisitor.getId())) {

                                        registrantIsRepresentative = true;
                                }

                                continue;
                        }

                        // Người đi cùng phải có thông tin đầy đủ.
                        validateStoredAccompanyingParticipant(participant);
                }

                // 7. Phải có chính xác một người đại diện.
                if (representativeCount != 1) {
                        throw new IllegalArgumentException(
                                        "Đăng ký phải có chính xác một người đại diện.");
                }

                if (!registrantIsRepresentative) {
                        throw new IllegalArgumentException(
                                        "Người đại diện phải là người đăng ký.");
                }

                // 8. Cập nhật lại snapshot người đại diện trước khi gửi.
                RegistrationParticipant representative = registration.getParticipants()
                                .stream()
                                .filter(p -> STATUS_ACTIVE.equalsIgnoreCase(p.getStatus()))
                                .filter(p -> Boolean.TRUE.equals(p.getRepresentative()))
                                .findFirst()
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "Không tìm thấy người đại diện."));

                updateRepresentativeParticipant(
                                representative,
                                registrant,
                                representativeRelationship);

                // 9. Sinh QR token duy nhất.
                String qrToken = generateQrToken();

                registration.setQrToken(qrToken);
                registration.setStatus(STATUS_SUBMITTED);

                VisitRegistration savedRegistration = registrationRepository.saveAndFlush(registration);

                return toResponse(savedRegistration);
        }

        /**
         * Kiểm tra lại snapshot thông tin người đi cùng trước khi gửi đăng ký.
         */
        private void validateStoredAccompanyingParticipant(
                        RegistrationParticipant participant) {

                if (participant.getVisitor() != null) {
                        throw new IllegalArgumentException(
                                        "Người đi cùng phải được lưu bằng thông tin khai báo trực tiếp.");
                }

                if (participant.getFullName() == null || participant.getFullName().isBlank()) {
                        throw new IllegalArgumentException(
                                        "Họ tên người đi cùng không được để trống.");
                }

                if (participant.getDateOfBirth() == null
                                || participant.getDateOfBirth().isAfter(LocalDate.now())) {
                        throw new IllegalArgumentException(
                                        "Ngày sinh người đi cùng không hợp lệ.");
                }

                if (participant.getIdentityDocumentType() == null
                                || participant.getIdentityDocumentType().isBlank()) {
                        throw new IllegalArgumentException(
                                        "Loại giấy tờ tùy thân không được để trống.");
                }

                if (participant.getIdentityDocumentNumber() == null
                                || participant.getIdentityDocumentNumber().isBlank()) {
                        throw new IllegalArgumentException(
                                        "Số giấy tờ tùy thân không được để trống.");
                }

                if (participant.getRelationshipType() == null
                                || participant.getRelationshipType().isBlank()) {
                        throw new IllegalArgumentException(
                                        "Mối quan hệ với quân nhân không được để trống.");
                }

                participant.setFullName(participant.getFullName().trim());
                participant.setIdentityDocumentType(participant.getIdentityDocumentType().trim());
                participant.setIdentityDocumentNumber(participant.getIdentityDocumentNumber().trim());
                participant.setRelationshipType(participant.getRelationshipType().trim());
                participant.setPhone(normalizePhone(participant.getPhone()));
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

                Visitor registrant = findActiveRegistrant(currentUser);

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

                Visitor registrant = findActiveRegistrant(currentUser);

                VisitRegistration registration = registrationRepository
                                .findByIdAndRegistrantVisitor_Id(
                                                registrationId,
                                                registrant.getId())
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "Không tìm thấy đăng ký."));

                return toResponse(registration);
        }
}
