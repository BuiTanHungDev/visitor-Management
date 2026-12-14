
package com.visitor.management.notification.service;

import com.visitor.management.notification.entity.Notification;
import com.visitor.management.notification.entity.NotificationRecipient;
import com.visitor.management.notification.repository.NotificationRepository;
import com.visitor.management.organization.entity.OrganizationUnit;
import com.visitor.management.organization.entity.UserOrganizationUnit;
import com.visitor.management.organization.repository.UserOrganizationUnitRepository;
import com.visitor.management.registration.entity.VisitRegistration;
import com.visitor.management.user.entity.User;
import com.visitor.management.user.repository.UserRepository;
import com.visitor.management.user.repository.UserRoleRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.time.OffsetDateTime;

import java.util.Set;

@Service
@RequiredArgsConstructor
@Transactional
public class NotificationService {

        private static final String TYPE_VISIT_REGISTRATION_SUBMITTED = "VISIT_REGISTRATION_SUBMITTED";

        private static final String TYPE_VISIT_REGISTRATION_RESUBMITTED = "VISIT_REGISTRATION_RESUBMITTED";

        private static final String TYPE_VISIT_REGISTRATION_RETURNED = "VISIT_REGISTRATION_RETURNED";

        private static final String TYPE_VISIT_REGISTRATION_VERIFIED = "VISIT_REGISTRATION_VERIFIED";

        private static final String TYPE_VISIT_REGISTRATION_APPROVED = "VISIT_REGISTRATION_APPROVED";

        private static final String TYPE_VISIT_REGISTRATION_REJECTED = "VISIT_REGISTRATION_REJECTED";

        private static final String REFERENCE_TYPE_VISIT_REGISTRATION = "VISIT_REGISTRATION";

        private static final String ROLE_ADMIN = "ADMIN";

        private static final String CHANNEL_IN_APP = "IN_APP";

        private static final String DELIVERY_STATUS_DELIVERED = "DELIVERED";

        private static final String AUDIENCE_REGISTRANT = "REGISTRANT";
        private static final String TYPE_VISIT_REGISTRATION_CHECKED_OUT = "VISIT_REGISTRATION_CHECKED_OUT";
        private final NotificationRepository notificationRepository;
        private final DutyOfficerResolver dutyOfficerResolver;
        private final UserRepository userRepository;
        private static final String ROLE_COORDINATOR = "COORDINATOR";
        private static final String STATUS_ACTIVE = "ACTIVE";

        private final UserOrganizationUnitRepository userOrganizationUnitRepository;
        private final UserRoleRepository userRoleRepository;

        /**
         * Thông báo khi thân nhân gửi đăng ký lần đầu
         * hoặc gửi lại hồ sơ sau khi chỉnh sửa.
         *
         * Người nhận:
         * - Cán bộ trực ban phụ trách đơn vị quân nhân.
         * - Tất cả tài khoản ADMIN đang hoạt động.
         */
        public void notifyRegistrationSubmitted(
                        VisitRegistration registration,
                        User submittedBy,
                        boolean resubmitted) {

                if (registration == null) {
                        throw new IllegalArgumentException(
                                        "Thông tin đăng ký thăm khách không được để trống.");
                }

                if (submittedBy == null) {
                        throw new IllegalArgumentException(
                                        "Không xác định được tài khoản gửi đăng ký.");
                }

                if (registration.getSoldier() == null
                                || registration.getSoldier().getUnit() == null) {
                        throw new IllegalStateException(
                                        "Không xác định được quân nhân hoặc đơn vị của quân nhân.");
                }

                OrganizationUnit soldierUnit = registration.getSoldier().getUnit();

                // Xác định cán bộ trực ban phụ trách đơn vị.
                User dutyOfficer = dutyOfficerResolver.resolveDutyOfficer(soldierUnit);

                if (dutyOfficer == null) {
                        throw new IllegalStateException(
                                        "Không tìm thấy cán bộ trực ban phụ trách đơn vị.");
                }

                // Lấy tất cả ADMIN đang hoạt động.
                List<User> activeAdmins = userRepository.findActiveUsersByRoleCode(ROLE_ADMIN);

                // Dùng Map theo User ID để loại bỏ người nhận trùng.
                Map<UUID, User> recipients = new LinkedHashMap<>();

                recipients.put(dutyOfficer.getId(), dutyOfficer);

                for (User admin : activeAdmins) {
                        if (admin != null && admin.getId() != null) {
                                recipients.put(admin.getId(), admin);
                        }
                }
             
                addCoordinatorRecipients(soldierUnit, recipients);
                Instant now = Instant.now();

                Notification notification = new Notification();

                notification.setId(UUID.randomUUID());
                notification.setNotificationCode(generateNotificationCode());

                notification.setTitle(
                                resubmitted
                                                ? "Có hồ sơ đăng ký thăm khách được gửi lại"
                                                : "Có đăng ký thăm khách mới");

                notification.setContent(
                                buildNotificationContent(registration, resubmitted));

                notification.setNotificationType(
                                resubmitted
                                                ? TYPE_VISIT_REGISTRATION_RESUBMITTED
                                                : TYPE_VISIT_REGISTRATION_SUBMITTED);

                notification.setReferenceType(
                                REFERENCE_TYPE_VISIT_REGISTRATION);

                notification.setReferenceId(registration.getId());
                notification.setCreatedByUser(submittedBy);

                notification.setMetadata(
                                buildMetadata(registration, soldierUnit, resubmitted));

                // Tạo một bản ghi người nhận cho từng tài khoản.
                for (User recipientUser : recipients.values()) {

                        NotificationRecipient recipient = new NotificationRecipient();

                        recipient.setId(UUID.randomUUID());
                        recipient.setNotification(notification);
                        recipient.setUser(recipientUser);
                        recipient.setDeliveryChannel(CHANNEL_IN_APP);
                        recipient.setDeliveryStatus(DELIVERY_STATUS_DELIVERED);
                        recipient.setSentAt(now);
                        recipient.setDeliveredAt(now);
                        recipient.setReadAt(null);

                        notification.getRecipients().add(recipient);
                }

                // Cascade ALL lưu thông báo và toàn bộ người nhận.
                notificationRepository.save(notification);
        }

        /**
         * Thông báo khi toàn bộ nhóm thân nhân đã Checkout tại cổng chính.
         *
         * Người nhận duy nhất:
         * Trực ban phụ trách đơn vị quân nhân.
         *
         * Không gửi cho Đầu mối đơn vị.
         */
        public void notifyRegistrationCheckedOut(
                        VisitRegistration registration,
                        User checkedOutBy,
                        int participantCount,
                        OffsetDateTime checkedOutAt) {

                if (registration == null) {
                        throw new IllegalArgumentException(
                                        "Thông tin đăng ký thăm khách không được để trống.");
                }

                if (checkedOutBy == null) {
                        throw new IllegalArgumentException(
                                        "Không xác định được cán bộ cổng xác nhận Checkout.");
                }

                if (registration.getSoldier() == null
                                || registration.getSoldier().getUnit() == null) {
                        throw new IllegalStateException(
                                        "Không xác định được quân nhân hoặc đơn vị của quân nhân.");
                }

                if (participantCount <= 0 || checkedOutAt == null) {
                        throw new IllegalArgumentException(
                                        "Thông tin Checkout không hợp lệ.");
                }

                OrganizationUnit soldierUnit = registration.getSoldier().getUnit();

                User dutyOfficer = dutyOfficerResolver.resolveDutyOfficer(soldierUnit);

                if (dutyOfficer == null || dutyOfficer.getId() == null) {
                        throw new IllegalStateException(
                                        "Không tìm thấy cán bộ trực ban phụ trách đơn vị.");
                }

                Instant now = Instant.now();

                Notification notification = new Notification();

                notification.setId(UUID.randomUUID());
                notification.setNotificationCode(generateNotificationCode());
                notification.setTitle("Nhóm thân nhân đã Checkout");
                notification.setContent(
                                "Nhóm thân nhân của lượt đăng ký "
                                                + registration.getRegistrationCode()
                                                + " đã hoàn tất Checkout tại cổng chính.\n"
                                                + "Quân nhân: "
                                                + registration.getSoldier().getFullName()
                                                + "\nĐơn vị: "
                                                + soldierUnit.getUnitName()
                                                + "\nNgày thăm: "
                                                + registration.getVisitDate()
                                                + "\nSố người đã Checkout: "
                                                + participantCount
                                                + "\nThời điểm Checkout: "
                                                + checkedOutAt
                                                + "\nCán bộ cổng xác nhận: "
                                                + checkedOutBy.getFullName());

                notification.setNotificationType(
                                TYPE_VISIT_REGISTRATION_CHECKED_OUT);

                notification.setReferenceType(
                                REFERENCE_TYPE_VISIT_REGISTRATION);

                notification.setReferenceId(registration.getId());
                notification.setCreatedByUser(checkedOutBy);

                Map<String, Object> metadata = new HashMap<>();

                metadata.put("registrationId", registration.getId().toString());
                metadata.put("registrationCode", registration.getRegistrationCode());
                metadata.put("soldierName", registration.getSoldier().getFullName());
                metadata.put("soldierUnitId", soldierUnit.getId().toString());
                metadata.put("soldierUnitCode", soldierUnit.getUnitCode());
                metadata.put("soldierUnitName", soldierUnit.getUnitName());
                metadata.put("visitDate", registration.getVisitDate().toString());
                metadata.put("participantCount", participantCount);
                metadata.put("checkedOutAt", checkedOutAt.toString());
                metadata.put("audience", "DUTY_OFFICER");

                notification.setMetadata(metadata);
                notification.setRecipients(new HashSet<>());

                NotificationRecipient recipient = new NotificationRecipient();

                recipient.setId(UUID.randomUUID());
                recipient.setNotification(notification);
                recipient.setUser(dutyOfficer);
                recipient.setDeliveryChannel(CHANNEL_IN_APP);
                recipient.setDeliveryStatus(DELIVERY_STATUS_DELIVERED);
                recipient.setSentAt(now);
                recipient.setDeliveredAt(now);
                recipient.setReadAt(null);

                notification.getRecipients().add(recipient);

                notificationRepository.save(notification);
        }

        /**
         * Thông báo cho thân nhân khi hồ sơ được yêu cầu bổ sung.
         */
        public void notifyRegistrationReturned(
                        VisitRegistration registration,
                        User actor,
                        String reason) {

                String normalizedReason = requireReason(
                                reason,
                                "Lý do yêu cầu bổ sung hồ sơ không được để trống.");

                notifyRegistrantOfResult(
                                registration,
                                actor,
                                TYPE_VISIT_REGISTRATION_RETURNED,
                                "Hồ sơ đăng ký thăm khách cần bổ sung",
                                "Hồ sơ đăng ký thăm khách của bạn cần được bổ sung hoặc chỉnh sửa. "
                                                + "Lý do: " + normalizedReason,
                                "RETURNED",
                                normalizedReason);
        }

        /**
         * Thông báo cho thân nhân khi hồ sơ đã được xác minh.
         * Hồ sơ vẫn đang chờ phê duyệt, chưa được cấp QR.
         */
        public void notifyRegistrationVerified(
                        VisitRegistration registration,
                        User actor,
                        String notes) {

                String content = "Hồ sơ đăng ký thăm khách của bạn đã được xác minh thành công "
                                + "và đang chờ phê duyệt. "
                                + "Mã QR sẽ được cấp sau khi hồ sơ được phê duyệt.";

                if (notes != null && !notes.isBlank()) {
                        content += " Ghi chú: " + notes.trim();
                }

                notifyRegistrantOfResult(
                                registration,
                                actor,
                                TYPE_VISIT_REGISTRATION_VERIFIED,
                                "Hồ sơ đăng ký thăm khách đã được xác minh",
                                content,
                                "VERIFIED",
                                notes);
        }

        /**
         * Thông báo cho thân nhân khi hồ sơ được phê duyệt.
         * Đây là thời điểm hồ sơ đã được cấp QR.
         */
        public void notifyRegistrationApproved(
                        VisitRegistration registration,
                        User actor,
                        String notes) {

                String content = "Hồ sơ đăng ký thăm khách của bạn đã được phê duyệt. "
                                + "Mã QR thăm khách đã được cấp. "
                                + "Vui lòng mở chi tiết hồ sơ để xem mã QR.";

                if (notes != null && !notes.isBlank()) {
                        content += " Ghi chú: " + notes.trim();
                }

                notifyRegistrantOfResult(
                                registration,
                                actor,
                                TYPE_VISIT_REGISTRATION_APPROVED,
                                "Hồ sơ đăng ký thăm khách đã được phê duyệt",
                                content,
                                "APPROVED",
                                notes);
        }

        /**
         * Thông báo cho thân nhân khi hồ sơ bị từ chối.
         */
        public void notifyRegistrationRejected(
                        VisitRegistration registration,
                        User actor,
                        String reason) {

                String normalizedReason = requireReason(
                                reason,
                                "Lý do từ chối hồ sơ không được để trống.");

                notifyRegistrantOfResult(
                                registration,
                                actor,
                                TYPE_VISIT_REGISTRATION_REJECTED,
                                "Hồ sơ đăng ký thăm khách không được chấp nhận",
                                "Hồ sơ đăng ký thăm khách của bạn không được chấp nhận. "
                                                + "Lý do: " + normalizedReason,
                                "REJECTED",
                                normalizedReason);
        }

        /**
         * Tạo và gửi thông báo kết quả xử lý cho thân nhân đứng tên đăng ký.
         *
         * Người nhận duy nhất:
         * Tài khoản User liên kết với Visitor của hồ sơ.
         */
        private void notifyRegistrantOfResult(
                        VisitRegistration registration,
                        User actor,
                        String notificationType,
                        String title,
                        String content,
                        String status,
                        String detail) {

                if (registration == null) {
                        throw new IllegalArgumentException(
                                        "Hồ sơ đăng ký không được để trống.");
                }

                if (actor == null) {
                        throw new IllegalArgumentException(
                                        "Người thực hiện xử lý không được để trống.");
                }

                if (registration.getRegistrantVisitor() == null
                                || registration.getRegistrantVisitor().getUser() == null) {
                        throw new IllegalStateException(
                                        "Không tìm thấy tài khoản thân nhân đứng tên đăng ký.");
                }

                if (registration.getId() == null) {
                        throw new IllegalStateException(
                                        "Hồ sơ đăng ký chưa có mã định danh.");
                }

                User registrant = registration.getRegistrantVisitor().getUser();

                Instant now = Instant.now();

                Notification notification = new Notification();

                notification.setId(UUID.randomUUID());
                notification.setNotificationCode(generateNotificationCode());
                notification.setTitle(title);
                notification.setContent(content);
                notification.setNotificationType(notificationType);
                notification.setReferenceType(
                                REFERENCE_TYPE_VISIT_REGISTRATION);
                notification.setReferenceId(registration.getId());
                notification.setCreatedByUser(actor);

                // Metadata phục vụ hiển thị và điều hướng ở frontend.
                Map<String, Object> metadata = new HashMap<>();

                metadata.put(
                                "registrationId",
                                registration.getId().toString());

                metadata.put(
                                "registrationCode",
                                registration.getRegistrationCode());

                metadata.put(
                                "status",
                                status);

                metadata.put(
                                "audience",
                                AUDIENCE_REGISTRANT);

                metadata.put(
                                "notificationType",
                                notificationType);

                if (registration.getSoldier() != null) {
                        metadata.put(
                                        "soldierName",
                                        registration.getSoldier().getFullName());

                        if (registration.getSoldier().getUnit() != null) {
                                metadata.put(
                                                "soldierUnitName",
                                                registration.getSoldier().getUnit().getUnitName());
                        }
                }

                if (registration.getVisitDate() != null) {
                        metadata.put(
                                        "visitDate",
                                        registration.getVisitDate().toString());
                }

                if (detail != null && !detail.isBlank()) {
                        metadata.put("detail", detail.trim());
                }

                notification.setMetadata(metadata);

                // Chỉ tạo một người nhận: thân nhân đứng tên đăng ký.
                notification.setRecipients(new HashSet<>());

                NotificationRecipient recipient = new NotificationRecipient();

                recipient.setId(UUID.randomUUID());
                recipient.setNotification(notification);
                recipient.setUser(registrant);
                recipient.setDeliveryChannel(CHANNEL_IN_APP);
                recipient.setDeliveryStatus(DELIVERY_STATUS_DELIVERED);
                recipient.setSentAt(now);
                recipient.setDeliveredAt(now);
                recipient.setReadAt(null);

                notification.getRecipients().add(recipient);

                notificationRepository.save(notification);
        }

        /**
         * Kiểm tra và chuẩn hóa lý do xử lý.
         */
        private String requireReason(
                        String reason,
                        String errorMessage) {

                if (reason == null || reason.isBlank()) {
                        throw new IllegalArgumentException(errorMessage);
                }

                return reason.trim();
        }

        /**
         * Tạo mã thông báo duy nhất.
         */
        private String generateNotificationCode() {

                return "NTF-"
                                + UUID.randomUUID()
                                                .toString()
                                                .replace("-", "")
                                                .toUpperCase();
        }

        /**
         * Tạo nội dung thông báo hồ sơ mới/gửi lại.
         */
        private String buildNotificationContent(
                        VisitRegistration registration,
                        boolean resubmitted) {

                String soldierName = registration.getSoldier().getFullName();

                String unitName = registration.getSoldier().getUnit().getUnitName();

                String openingMessage = resubmitted
                                ? "Có hồ sơ đăng ký thăm khách đã được thân nhân chỉnh sửa và gửi lại."
                                : "Có đăng ký thăm khách mới đã được gửi thành công.";

                return openingMessage + "\n"
                                + "Mã đăng ký: "
                                + registration.getRegistrationCode() + "\n"
                                + "Quân nhân: "
                                + soldierName + "\n"
                                + "Đơn vị: "
                                + unitName + "\n"
                                + "Ngày thăm: "
                                + registration.getVisitDate() + "\n"
                                + "Thời gian dự kiến: "
                                + registration.getExpectedArrivalTime()
                                + " - "
                                + registration.getExpectedDepartureTime()
                                + "\n"
                                + "Đề nghị trực ban kiểm tra thông tin đăng ký "
                                + "và thông báo cho đơn vị liên quan.";
        }

        /**
         * Tạo metadata cho thông báo hồ sơ mới/gửi lại.
         */
        private Map<String, Object> buildMetadata(
                        VisitRegistration registration,
                        OrganizationUnit soldierUnit,
                        boolean resubmitted) {

                Map<String, Object> metadata = new HashMap<>();

                metadata.put(
                                "registrationCode",
                                registration.getRegistrationCode());

                metadata.put(
                                "soldierName",
                                registration.getSoldier().getFullName());

                metadata.put(
                                "soldierUnitId",
                                soldierUnit.getId().toString());

                metadata.put(
                                "soldierUnitCode",
                                soldierUnit.getUnitCode());

                metadata.put(
                                "soldierUnitName",
                                soldierUnit.getUnitName());

                metadata.put(
                                "visitDate",
                                registration.getVisitDate().toString());

                metadata.put(
                                "expectedArrivalTime",
                                registration.getExpectedArrivalTime().toString());

                metadata.put(
                                "expectedDepartureTime",
                                registration.getExpectedDepartureTime().toString());

                metadata.put(
                                "resubmitted",
                                resubmitted);

                return metadata;
        }

        private void addCoordinatorRecipients(
                        OrganizationUnit soldierUnit,
                        Map<UUID, User> recipients) {
                if (soldierUnit == null) {
                        return;
                }

                Set<UUID> visitedUnitIds = new HashSet<>();

                OrganizationUnit currentUnit = soldierUnit;

                while (currentUnit != null) {
                        UUID unitId = currentUnit.getId();

                        // Tránh vòng lặp nếu dữ liệu cây đơn vị không hợp lệ.
                        if (unitId == null || !visitedUnitIds.add(unitId)) {
                                break;
                        }

                        List<UserOrganizationUnit> assignments = userOrganizationUnitRepository
                                        .findByOrganizationUnit_IdAndStatus(
                                                        unitId,
                                                        STATUS_ACTIVE);

                        for (UserOrganizationUnit assignment : assignments) {
                                User coordinator = assignment.getUser();

                                if (coordinator == null || coordinator.getId() == null) {
                                        continue;
                                }

                                boolean hasCoordinatorRole = userRoleRepository.existsByUser_IdAndRole_CodeIgnoreCase(
                                                coordinator.getId(),
                                                ROLE_COORDINATOR);

                                if (hasCoordinatorRole) {
                                        recipients.putIfAbsent(coordinator.getId(), coordinator);
                                }
                        }

                        currentUnit = currentUnit.getParentUnit();
                }
        }
}
