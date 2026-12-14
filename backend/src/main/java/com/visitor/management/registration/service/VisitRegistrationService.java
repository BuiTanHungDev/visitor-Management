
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
import com.visitor.management.notification.service.NotificationService;
import java.time.Instant;

import com.visitor.management.organization.entity.OrganizationUnit;
import com.visitor.management.organization.service.CoordinatorOrganizationScopeService;
import org.springframework.security.access.AccessDeniedException;
import java.util.Set;
import com.visitor.management.gate.dto.VisitAttendanceResponse;
import com.visitor.management.gate.entity.VisitAttendance;
import com.visitor.management.gate.repository.VisitAttendanceRepository;

import java.util.Collection;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.HashSet;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class VisitRegistrationService {

        private static final String CHANNEL_ONLINE = "ONLINE";

        private static final String STATUS_DRAFT = "DRAFT";
        private static final String STATUS_ACTIVE = "ACTIVE";
        private static final String STATUS_SUBMITTED = "SUBMITTED";
        private static final String STATUS_UNDER_REVIEW = "UNDER_REVIEW";
        private static final String STATUS_RETURNED = "RETURNED";
        private static final String STATUS_VERIFIED = "VERIFIED";
        private static final String STATUS_APPROVED = "APPROVED";
        private static final String STATUS_REJECTED = "REJECTED";
        private static final SecureRandom SECURE_RANDOM = new SecureRandom();

        private final VisitRegistrationRepository registrationRepository;
        private final SoldierRepository soldierRepository;
        private final VisitorRepository visitorRepository;
        private final VisitorSoldierRelationshipRepository relationshipRepository;
        private final NotificationService notificationService;
        private final CoordinatorOrganizationScopeService coordinatorOrganizationScopeService;
        private final VisitAttendanceRepository attendanceRepository;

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
                // 3. Lấy quan hệ nếu đã được khai báo.
                // Không bắt buộc phải có quan hệ trước với quân nhân.
                VisitorSoldierRelationship representativeRelationship = findRelationshipIfExists(
                                registrant.getId(),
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

                // Tạo thông báo cho trực ban phụ trách đơn vị quân nhân.
                // notificationService.notifyRegistrationSubmitted(
                // savedRegistration,
                // currentUser);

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
        /**
         * Tìm quan hệ giữa thân nhân và quân nhân nếu đã được khai báo.
         *
         * Không bắt buộc phải có quan hệ để đăng ký thăm khách.
         */
        private VisitorSoldierRelationship findRelationshipIfExists(
                        UUID visitorId,
                        UUID soldierId) {

                return relationshipRepository
                                .findByVisitor_IdAndSoldier_IdAndStatusAndSoldier_Status(
                                                visitorId,
                                                soldierId,
                                                STATUS_ACTIVE,
                                                STATUS_ACTIVE)
                                .orElse(null);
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
                                relationship != null
                                                ? relationship.getRelationshipType()
                                                : null);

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

        /**
         * Chuyển Entity sang Response DTO mặc định.
         * Dùng cho các luồng không thuộc Coordinator.
         */
        private VisitRegistrationResponse toResponse(
                        VisitRegistration registration) {

                return toResponse(
                                registration,
                                null,
                                null,
                                List.of());
        }

        /**
         * Chuyển Entity sang Response DTO, bổ sung thông tin
         * đơn vị và tình trạng tiếp nhận dành cho Coordinator.
         */
        private VisitRegistrationResponse toResponse(
                        VisitRegistration registration,
                        String soldierUnitName,
                        String soldierUnitFullPath,
                        List<VisitAttendanceResponse> attendances) {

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

                                // Lịch sử tiếp nhận
                                registration.getReviewedBy() != null
                                                ? registration.getReviewedBy().getId()
                                                : null,
                                registration.getReviewedAt(),

                                // Lịch sử trả hồ sơ
                                registration.getReturnedBy() != null
                                                ? registration.getReturnedBy().getId()
                                                : null,
                                registration.getReturnedAt(),
                                registration.getReturnReason(),

                                // Lịch sử xác minh
                                registration.getVerifiedBy() != null
                                                ? registration.getVerifiedBy().getId()
                                                : null,
                                registration.getVerifiedAt(),
                                registration.getVerificationNotes(),

                                // Lịch sử phê duyệt
                                registration.getApprovedBy() != null
                                                ? registration.getApprovedBy().getId()
                                                : null,
                                registration.getApprovedAt(),
                                registration.getApprovalNotes(),

                                // Lịch sử từ chối
                                registration.getRejectedBy() != null
                                                ? registration.getRejectedBy().getId()
                                                : null,
                                registration.getRejectedAt(),
                                registration.getRejectionReason(),

                                participants,

                                registration.getCreatedAt(),
                                registration.getUpdatedAt(),

                                // Thông tin bổ sung dành cho Coordinator
                                soldierUnitName,
                                soldierUnitFullPath,
                                attendances);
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

                // 3. Cho phép chỉnh sửa DRAFT hoặc RETURNED.
                String currentStatus = registration.getStatus();

                if (!STATUS_DRAFT.equalsIgnoreCase(currentStatus)
                                && !STATUS_RETURNED.equalsIgnoreCase(currentStatus)) {
                        throw new IllegalArgumentException(
                                        "Chỉ có thể chỉnh sửa đăng ký ở trạng thái DRAFT hoặc RETURNED.");
                }

                validateVisitDateAndTime(request);

                // 4. Kiểm tra quân nhân.
                Soldier soldier = findActiveSoldier(request.getSoldierId());

                // 5. Kiểm tra quan hệ người đại diện với quân nhân.
                // 3. Lấy thông tin quan hệ nếu đã được khai báo.
                // Không bắt buộc phải có quan hệ trước với quân nhân.
                VisitorSoldierRelationship representativeRelationship = findRelationshipIfExists(registrant.getId(),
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
                                relationship != null
                                                ? relationship.getRelationshipType()
                                                : null);

                participant.setPhone(registrant.getPhone());

                participant.setRepresentative(true);
                participant.setStatus(STATUS_ACTIVE);
        }

        /**
         * Gửi đăng ký và cấp QR token.
         */

        /**
         * Gửi đăng ký để chờ cán bộ đăng ký tiếp nhận và xác minh.
         *
         * Cho phép:
         * - DRAFT -> SUBMITTED
         * - RETURNED -> SUBMITTED
         *
         * Chưa sinh QR tại bước này.
         * QR chỉ được sinh sau khi đăng ký được phê duyệt.
         *
         * Giữ nguyên lịch sử tiếp nhận và trả hồ sơ trước đó.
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

                // 3. Chỉ cho phép gửi mới hoặc gửi lại hồ sơ.
                String currentStatus = registration.getStatus();

                // Ghi nhận đây có phải là hồ sơ được gửi lại sau khi bổ sung hay không.
                boolean resubmitted = STATUS_RETURNED.equalsIgnoreCase(currentStatus);

                if (!STATUS_DRAFT.equalsIgnoreCase(currentStatus)
                                && !STATUS_RETURNED.equalsIgnoreCase(currentStatus)) {

                        throw new IllegalArgumentException(
                                        "Chỉ có thể gửi đăng ký ở trạng thái DRAFT hoặc RETURNED.");
                }

                // 4. Kiểm tra quân nhân còn hoạt động.
                Soldier soldier = registration.getSoldier();

                if (soldier == null
                                || !STATUS_ACTIVE.equalsIgnoreCase(soldier.getStatus())) {

                        throw new IllegalArgumentException(
                                        "Quân nhân hiện không hoạt động.");
                }

                // 5. Lấy quan hệ nếu có.
                // Không bắt buộc phải khai báo quan hệ trước.
                VisitorSoldierRelationship representativeRelationship = findRelationshipIfExists(
                                registrant.getId(),
                                soldier.getId());

                // 6. Kiểm tra danh sách người tham gia.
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
                                                && registrant.getId().equals(participantVisitor.getId())) {

                                        registrantIsRepresentative = true;
                                }

                                continue;
                        }

                        // Kiểm tra thông tin người đi cùng.
                        validateStoredAccompanyingParticipant(participant);
                }

                // 7. Phải có chính xác một người đại diện.
                if (representativeCount != 1) {
                        throw new IllegalArgumentException(
                                        "Đăng ký phải có chính xác một người đại diện.");
                }

                // Người đăng ký phải là người đại diện.
                if (!registrantIsRepresentative) {
                        throw new IllegalArgumentException(
                                        "Người đại diện phải là người đăng ký.");
                }

                // 8. Lấy người đại diện.
                RegistrationParticipant representative = registration.getParticipants()
                                .stream()
                                .filter(p -> STATUS_ACTIVE.equalsIgnoreCase(p.getStatus()))
                                .filter(p -> Boolean.TRUE.equals(p.getRepresentative()))
                                .findFirst()
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "Không tìm thấy người đại diện."));

                // 9. Cập nhật snapshot thông tin người đại diện.
                updateRepresentativeParticipant(
                                representative,
                                registrant,
                                representativeRelationship);

                // 10. Chuyển trạng thái sang SUBMITTED.
                registration.setStatus(STATUS_SUBMITTED);

                // 11. Giữ nguyên lịch sử xử lý trước đó.
                // Không xóa:
                // - reviewedBy
                // - reviewedAt
                // - returnedBy
                // - returnedAt
                // - returnReason

                // 12. Tuyệt đối chưa cấp QR.
                registration.setQrToken(null);

                // 13. Lưu hồ sơ.
                VisitRegistration savedRegistration = registrationRepository.saveAndFlush(registration);

                // 14. Gửi thông báo cho đầu mối trực ban phụ trách.
                notificationService.notifyRegistrationSubmitted(
                                savedRegistration,
                                currentUser,
                                resubmitted);

                return toResponse(savedRegistration);
        }

        /**
         * Lấy danh sách hồ sơ đang chờ cán bộ đăng ký xử lý.
         *
         * Bao gồm:
         * - SUBMITTED: Hồ sơ mới gửi.
         * - UNDER_REVIEW: Hồ sơ đang được kiểm tra.
         */
        @Transactional(readOnly = true)
        public List<VisitRegistrationResponse> getRegistrationsForVerification() {

                return registrationRepository
                                .findByStatusInOrderByCreatedAtAsc(
                                                List.of(
                                                                STATUS_SUBMITTED,
                                                                STATUS_UNDER_REVIEW))
                                .stream()
                                .map(this::toResponse)
                                .toList();
        }

        /**
         * Cán bộ đăng ký tiếp nhận hồ sơ để kiểm tra.
         *
         * SUBMITTED -> UNDER_REVIEW
         *
         * Ghi nhận cán bộ tiếp nhận và thời điểm tiếp nhận mới nhất.
         * Giữ nguyên lịch sử trả hồ sơ trước đó.
         * Không cấp QR trong giai đoạn xác minh.
         */
        @Transactional
        public VisitRegistrationResponse startVerification(
                        UUID registrationId,
                        User currentUser) {

                // 1. Kiểm tra cán bộ tiếp nhận.
                if (currentUser == null) {
                        throw new IllegalArgumentException(
                                        "Không xác định được cán bộ tiếp nhận hồ sơ.");
                }

                // 2. Tìm hồ sơ.
                VisitRegistration registration = registrationRepository
                                .findById(registrationId)
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "Không tìm thấy đăng ký."));

                // 3. Chỉ tiếp nhận hồ sơ đang chờ xử lý.
                if (!STATUS_SUBMITTED.equalsIgnoreCase(registration.getStatus())) {
                        throw new IllegalArgumentException(
                                        "Chỉ có thể tiếp nhận hồ sơ đang ở trạng thái SUBMITTED.");
                }

                // 4. Chuyển trạng thái.
                registration.setStatus(STATUS_UNDER_REVIEW);

                // 5. Cập nhật thông tin cán bộ tiếp nhận.
                registration.setReviewedBy(currentUser);
                registration.setReviewedAt(Instant.now());

                // 6. Giữ nguyên lịch sử trả hồ sơ:
                // returnedBy, returnedAt, returnReason.

                // 7. Đảm bảo chưa có QR.
                registration.setQrToken(null);

                // 8. Lưu hồ sơ.
                VisitRegistration savedRegistration = registrationRepository.saveAndFlush(registration);

                return toResponse(savedRegistration);
        }

        /**
         * Trả hồ sơ cho thân nhân bổ sung hoặc chỉnh sửa.
         *
         * UNDER_REVIEW -> RETURNED
         *
         * Bắt buộc có lý do trả hồ sơ.
         */
        /**
         * Cán bộ trả hồ sơ để thân nhân bổ sung, chỉnh sửa.
         *
         * UNDER_REVIEW -> RETURNED
         *
         * Ghi nhận cán bộ trả hồ sơ, thời điểm trả và lý do trả.
         */
        @Transactional
        public VisitRegistrationResponse returnForCorrection(
                        UUID registrationId,
                        User currentUser,
                        String reason) {

                if (currentUser == null) {
                        throw new IllegalArgumentException(
                                        "Không xác định được cán bộ trả hồ sơ.");
                }

                if (reason == null || reason.isBlank()) {
                        throw new IllegalArgumentException(
                                        "Lý do trả hồ sơ không được để trống.");
                }

                VisitRegistration registration = registrationRepository
                                .findById(registrationId)
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "Không tìm thấy đăng ký."));

                if (!STATUS_UNDER_REVIEW.equalsIgnoreCase(
                                registration.getStatus())) {
                        throw new IllegalArgumentException(
                                        "Chỉ có thể trả hồ sơ đang ở trạng thái UNDER_REVIEW.");
                }

                // Chuyển trạng thái hồ sơ.
                registration.setStatus(STATUS_RETURNED);

                // Ghi nhận cán bộ trả hồ sơ và thời điểm trả.
                registration.setReturnedBy(currentUser);
                registration.setReturnedAt(Instant.now());

                // Ghi nhận lý do trả hồ sơ.
                registration.setReturnReason(reason.trim());

                // Hồ sơ bị trả không được có QR.
                registration.setQrToken(null);

                VisitRegistration savedRegistration = registrationRepository.saveAndFlush(registration);
                notificationService.notifyRegistrationReturned(
                                savedRegistration,
                                currentUser,
                                reason.trim());
                return toResponse(savedRegistration);
        }

        /**
         * Cán bộ đăng ký xác minh hồ sơ đạt yêu cầu.
         *
         * UNDER_REVIEW -> VERIFIED
         *
         * Ghi nhận cán bộ xác minh, thời điểm và ghi chú xác minh.
         * Không cấp QR tại bước này.
         */
        @Transactional
        public VisitRegistrationResponse verifyRegistration(
                        UUID registrationId,
                        User currentUser,
                        String verificationNotes) {

                // 1. Kiểm tra cán bộ xác minh.
                if (currentUser == null) {
                        throw new IllegalArgumentException(
                                        "Không xác định được cán bộ xác minh.");
                }

                // 2. Tìm hồ sơ.
                VisitRegistration registration = registrationRepository
                                .findById(registrationId)
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "Không tìm thấy đăng ký."));

                // 3. Chỉ xác minh hồ sơ đang được tiếp nhận.
                if (!STATUS_UNDER_REVIEW.equalsIgnoreCase(registration.getStatus())) {
                        throw new IllegalArgumentException(
                                        "Chỉ có thể xác minh hồ sơ đang ở trạng thái UNDER_REVIEW.");
                }

                // 4. Chuyển trạng thái.
                registration.setStatus(STATUS_VERIFIED);

                // 5. Ghi nhận cán bộ xác minh và thời điểm.
                registration.setVerifiedBy(currentUser);
                registration.setVerifiedAt(Instant.now());

                // 6. Lưu ghi chú xác minh.
                registration.setVerificationNotes(
                                verificationNotes == null || verificationNotes.isBlank()
                                                ? null
                                                : verificationNotes.trim());

                // 7. Giữ nguyên lịch sử trả hồ sơ trước đó.
                // Không xóa returnReason, returnedBy, returnedAt.

                // 8. VERIFIED vẫn chưa được cấp QR.
                registration.setQrToken(null);

                // 9. Lưu hồ sơ.
                VisitRegistration savedRegistration = registrationRepository.saveAndFlush(registration);
                notificationService.notifyRegistrationVerified(
                                savedRegistration,
                                currentUser,
                                verificationNotes);
                return toResponse(savedRegistration);
        }

        /**
         * Chỉ huy hoặc người có thẩm quyền phê duyệt đăng ký.
         *
         * VERIFIED -> APPROVED
         *
         * Chỉ cấp QR sau khi phê duyệt thành công.
         */
        @Transactional
        public VisitRegistrationResponse approveRegistration(
                        UUID registrationId,
                        User currentUser,
                        String approvalNotes) {

                // 1. Kiểm tra người phê duyệt.
                if (currentUser == null) {
                        throw new IllegalArgumentException(
                                        "Không xác định được người phê duyệt.");
                }

                // 2. Tìm hồ sơ.
                VisitRegistration registration = registrationRepository
                                .findById(registrationId)
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "Không tìm thấy đăng ký."));

                // 3. Chỉ phê duyệt hồ sơ đã xác minh.
                if (!STATUS_VERIFIED.equalsIgnoreCase(registration.getStatus())) {
                        throw new IllegalArgumentException(
                                        "Chỉ có thể phê duyệt hồ sơ đã được xác minh (VERIFIED).");
                }

                // 4. Kiểm tra thông tin QR chưa tồn tại.
                if (registration.getQrToken() != null
                                && !registration.getQrToken().isBlank()) {
                        throw new IllegalArgumentException(
                                        "Hồ sơ đã có mã QR, không thể cấp lại trong bước phê duyệt.");
                }

                // 5. Chuyển trạng thái phê duyệt.
                registration.setStatus(STATUS_APPROVED);

                // 6. Ghi nhận người phê duyệt và thời điểm.
                registration.setApprovedBy(currentUser);
                registration.setApprovedAt(Instant.now());

                // 7. Lưu ghi chú phê duyệt.
                registration.setApprovalNotes(
                                approvalNotes == null || approvalNotes.isBlank()
                                                ? null
                                                : approvalNotes.trim());

                // 8. Giữ nguyên lịch sử tiếp nhận, trả hồ sơ và xác minh.
                // Không xóa reviewedBy, reviewedAt,
                // returnedBy, returnedAt, returnReason,
                // verifiedBy, verifiedAt, verificationNotes.

                // 9. Xóa thông tin từ chối cũ nếu có.
                registration.setRejectedBy(null);
                registration.setRejectedAt(null);
                registration.setRejectionReason(null);

                // 10. Sinh QR duy nhất sau khi đủ điều kiện phê duyệt.
                registration.setQrToken(generateQrToken());

                // 11. Lưu hồ sơ.
                VisitRegistration savedRegistration = registrationRepository.saveAndFlush(registration);
                notificationService.notifyRegistrationApproved(
                                savedRegistration,
                                currentUser,
                                approvalNotes);
                return toResponse(savedRegistration);
        }

        /**
         * Từ chối đăng ký đã được xác minh.
         *
         * VERIFIED -> REJECTED
         *
         * Bắt buộc ghi nhận lý do, người từ chối và thời điểm từ chối.
         * Hồ sơ bị từ chối tuyệt đối không có QR.
         */
        @Transactional
        public VisitRegistrationResponse rejectRegistration(
                        UUID registrationId,
                        User currentUser,
                        String reason) {

                // 1. Kiểm tra người từ chối.
                if (currentUser == null) {
                        throw new IllegalArgumentException(
                                        "Không xác định được người từ chối.");
                }

                // 2. Kiểm tra lý do từ chối.
                if (reason == null || reason.isBlank()) {
                        throw new IllegalArgumentException(
                                        "Lý do từ chối đăng ký không được để trống.");
                }

                String normalizedReason = reason.trim();

                if (normalizedReason.length() > 2000) {
                        throw new IllegalArgumentException(
                                        "Lý do từ chối không được vượt quá 2000 ký tự.");
                }

                // 3. Tìm hồ sơ.
                VisitRegistration registration = registrationRepository
                                .findById(registrationId)
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "Không tìm thấy đăng ký."));

                // 4. Chỉ từ chối hồ sơ đã xác minh.
                if (!STATUS_VERIFIED.equalsIgnoreCase(registration.getStatus())) {
                        throw new IllegalArgumentException(
                                        "Chỉ có thể từ chối hồ sơ đã được xác minh (VERIFIED).");
                }

                // 5. Chuyển trạng thái.
                registration.setStatus(STATUS_REJECTED);

                // 6. Ghi nhận người từ chối và thời điểm.
                registration.setRejectedBy(currentUser);
                registration.setRejectedAt(Instant.now());
                registration.setRejectionReason(normalizedReason);

                // 7. Giữ nguyên lịch sử tiếp nhận, trả hồ sơ và xác minh.

                // 8. Hồ sơ bị từ chối tuyệt đối không có QR.
                registration.setQrToken(null);

                // 9. Lưu hồ sơ.
                VisitRegistration savedRegistration = registrationRepository.saveAndFlush(registration);
                notificationService.notifyRegistrationRejected(
                                savedRegistration,
                                currentUser,
                                reason.trim());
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

        /**
         * Xem chi tiết hồ sơ dành cho cán bộ tiếp nhận.
         * Chỉ cho phép xem hồ sơ đang chờ tiếp nhận hoặc đang được xử lý.
         */
        /**
         * Xem chi tiết hồ sơ dành cho cán bộ có quyền tiếp nhận.
         *
         * Cho phép xem hồ sơ ở tất cả trạng thái.
         * Việc xem chi tiết không làm thay đổi trạng thái hồ sơ
         * và không cấp thêm quyền xử lý hồ sơ.
         */
        @Transactional(readOnly = true)
        public VisitRegistrationResponse getRegistrationDetailForReview(
                        UUID registrationId) {

                VisitRegistration registration = registrationRepository
                                .findById(registrationId)
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "Không tìm thấy đăng ký."));

                return toResponse(registration);
        }

        /**
         * Lấy toàn bộ hồ sơ đăng ký dành cho cán bộ có quyền tiếp nhận.
         *
         * Bao gồm tất cả trạng thái, sắp xếp mới nhất trước.
         */
        @Transactional(readOnly = true)
        public List<VisitRegistrationResponse> getAllRegistrations() {

                return registrationRepository
                                .findAllByOrderByCreatedAtDesc()
                                .stream()
                                .map(this::toResponse)
                                .toList();
        }

        /**
         * Lấy danh sách hồ sơ đã xác minh,
         * đang chờ chỉ huy phê duyệt.
         *
         * Chỉ lấy hồ sơ VERIFIED.
         * Hồ sơ APPROVED hoặc REJECTED không xuất hiện trong danh sách.
         */
        @Transactional(readOnly = true)
        public List<VisitRegistrationResponse> getRegistrationsForApproval() {

                return registrationRepository
                                .findByStatusOrderByCreatedAtAsc(STATUS_VERIFIED)
                                .stream()
                                .map(this::toResponse)
                                .toList();
        }

        @Transactional(readOnly = true)
        public List<VisitRegistrationResponse> getCoordinatorRegistrations(
                        User currentUser) {

                Set<UUID> accessibleUnitIds = coordinatorOrganizationScopeService
                                .getAccessibleOrganizationUnitIds(currentUser);

                if (accessibleUnitIds.isEmpty()) {
                        return List.of();
                }

                List<VisitRegistration> registrations = registrationRepository.findAllForCoordinatorByUnitIds(
                                accessibleUnitIds);

                if (registrations.isEmpty()) {
                        return List.of();
                }

                List<UUID> registrationIds = registrations.stream()
                                .map(VisitRegistration::getId)
                                .toList();

                Map<UUID, List<VisitAttendance>> attendanceMap = attendanceRepository
                                .findByRegistration_IdIn(registrationIds)
                                .stream()
                                .collect(Collectors.groupingBy(
                                                attendance -> attendance.getRegistration().getId()));

                return registrations.stream()
                                .map(registration -> toCoordinatorResponse(
                                                registration,
                                                attendanceMap.getOrDefault(
                                                                registration.getId(),
                                                                List.of())))
                                .toList();
        }

        @Transactional(readOnly = true)
        public VisitRegistrationResponse getCoordinatorRegistrationDetail(
                        UUID registrationId,
                        User currentUser) {

                Set<UUID> accessibleUnitIds = coordinatorOrganizationScopeService
                                .getAccessibleOrganizationUnitIds(currentUser);

                if (accessibleUnitIds.isEmpty()) {
                        throw new AccessDeniedException(
                                        "Bạn chưa được phân công đơn vị quản lý.");
                }

                VisitRegistration registration = registrationRepository
                                .findCoordinatorDetailByIdAndUnitIds(
                                                registrationId,
                                                accessibleUnitIds)
                                .orElseThrow(() -> new AccessDeniedException(
                                                "Đăng ký không tồn tại hoặc nằm ngoài phạm vi quản lý của bạn."));

                List<VisitAttendance> attendances = attendanceRepository.findByRegistration_IdIn(
                                List.of(registrationId));

                return toCoordinatorResponse(registration, attendances);
        }

        /**
         * Xây dựng đường dẫn đơn vị của quân nhân.
         *
         * Thứ tự: đơn vị trực tiếp → đơn vị cấp cha → cấp cao nhất.
         * Ví dụ: a1 / b1 / c5 / d8 / e95
         */
        private String buildSoldierUnitFullPath(Soldier soldier) {

                if (soldier == null || soldier.getUnit() == null) {
                        return null;
                }

                List<String> unitCodes = new ArrayList<>();
                Set<UUID> visitedUnitIds = new HashSet<>();

                OrganizationUnit currentUnit = soldier.getUnit();

                while (currentUnit != null
                                && visitedUnitIds.add(currentUnit.getId())) {

                        String unitCode = currentUnit.getUnitCode();

                        if (unitCode != null && !unitCode.isBlank()) {
                                unitCodes.add(unitCode.trim().toLowerCase());
                        }

                        currentUnit = currentUnit.getParentUnit();
                }

                if (unitCodes.isEmpty()) {
                        return null;
                }

                return String.join(" / ", unitCodes);
        }

        /**
         * Chuyển đăng ký thành response dành cho Coordinator.
         */
        private VisitRegistrationResponse toCoordinatorResponse(
                        VisitRegistration registration,
                        List<VisitAttendance> attendances) {

                List<VisitAttendanceResponse> attendanceResponses = attendances.stream()
                                .map(this::toVisitAttendanceResponse)
                                .toList();

                Soldier soldier = registration.getSoldier();

                String soldierUnitName = null;

                if (soldier != null && soldier.getUnit() != null) {
                        soldierUnitName = soldier.getUnit().getUnitName();
                }

                String soldierUnitFullPath = buildSoldierUnitFullPath(soldier);

                return toResponse(
                                registration,
                                soldierUnitName,
                                soldierUnitFullPath,
                                attendanceResponses);
        }

        /**
         * Chuyển dữ liệu điểm danh thành DTO.
         */
        private VisitAttendanceResponse toVisitAttendanceResponse(
                        VisitAttendance attendance) {

                var participant = attendance.getParticipant();

                String participantName = participant.getFullName();

                if ((participantName == null || participantName.isBlank())
                                && participant.getVisitor() != null) {
                        participantName = participant.getVisitor().getFullName();
                }

                return new VisitAttendanceResponse(
                                attendance.getId(),
                                participant.getId(),
                                participantName,
                                participant.getRepresentative(),
                                attendance.getStatus(),

                                // Xác nhận vào cổng
                                attendance.getCheckedInAt(),
                                attendance.getCheckedInBy() != null
                                                ? attendance.getCheckedInBy().getId()
                                                : null,
                                attendance.getCheckedInBy() != null
                                                ? attendance.getCheckedInBy().getFullName()
                                                : null,

                                // Xác nhận ra cổng
                                attendance.getGateExitConfirmedAt(),
                                attendance.getGateExitConfirmedBy() != null
                                                ? attendance.getGateExitConfirmedBy().getId()
                                                : null,
                                attendance.getGateExitConfirmedBy() != null
                                                ? attendance.getGateExitConfirmedBy().getFullName()
                                                : null,

                                attendance.getNotes());
        }

}
