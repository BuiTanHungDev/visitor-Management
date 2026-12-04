
package com.visitor.management.notification.service;

import com.visitor.management.notification.entity.Notification;
import com.visitor.management.notification.entity.NotificationRecipient;
import com.visitor.management.notification.repository.NotificationRepository;
import com.visitor.management.organization.entity.OrganizationUnit;
import com.visitor.management.registration.entity.VisitRegistration;
import com.visitor.management.user.entity.User;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class NotificationService {

    private static final String TYPE_VISIT_REGISTRATION_SUBMITTED =
            "VISIT_REGISTRATION_SUBMITTED";

    private static final String REFERENCE_TYPE_VISIT_REGISTRATION =
            "VISIT_REGISTRATION";

    private static final String CHANNEL_IN_APP = "IN_APP";
    private static final String DELIVERY_STATUS_DELIVERED = "DELIVERED";

    private final NotificationRepository notificationRepository;
    private final DutyOfficerResolver dutyOfficerResolver;

    /**
     * Tạo thông báo đăng ký thăm khách đã được gửi thành công
     * và chuyển đến đúng cán bộ trực ban phụ trách.
     *
     * Phương thức này phải được gọi trong transaction submit
     * của VisitRegistrationService.
     */
    public void notifyRegistrationSubmitted(
            VisitRegistration registration,
            User submittedBy) {

        if (registration == null) {
            throw new IllegalArgumentException(
                    "Thông tin đăng ký thăm khách không được để trống."
            );
        }

        if (submittedBy == null) {
            throw new IllegalArgumentException(
                    "Không xác định được tài khoản gửi đăng ký."
            );
        }

        if (registration.getSoldier() == null
                || registration.getSoldier().getUnit() == null) {
            throw new IllegalStateException(
                    "Không xác định được quân nhân hoặc đơn vị của quân nhân."
            );
        }

        // Xác định chính xác trực ban nhận thông báo.
        OrganizationUnit soldierUnit =
                registration.getSoldier().getUnit();

        User dutyOfficer =
                dutyOfficerResolver.resolveDutyOfficer(soldierUnit);

        Instant now = Instant.now();

        // Tạo thông báo chính.
        Notification notification = new Notification();

        notification.setId(UUID.randomUUID());
        notification.setNotificationCode(
                generateNotificationCode()
        );
        notification.setTitle(
                "Có đăng ký thăm khách mới"
        );
        notification.setContent(
                buildNotificationContent(registration)
        );
        notification.setNotificationType(
                TYPE_VISIT_REGISTRATION_SUBMITTED
        );
        notification.setReferenceType(
                REFERENCE_TYPE_VISIT_REGISTRATION
        );
        notification.setReferenceId(registration.getId());
        notification.setCreatedByUser(submittedBy);
        notification.setMetadata(
                buildMetadata(registration, soldierUnit)
        );

        // Tạo người nhận thông báo IN_APP.
        NotificationRecipient recipient =
                new NotificationRecipient();

        recipient.setId(UUID.randomUUID());
        recipient.setNotification(notification);
        recipient.setUser(dutyOfficer);
        recipient.setDeliveryChannel(CHANNEL_IN_APP);
        recipient.setDeliveryStatus(DELIVERY_STATUS_DELIVERED);
        recipient.setSentAt(now);
        recipient.setDeliveredAt(now);
        recipient.setReadAt(null);

        // Gắn người nhận vào thông báo.
        notification.getRecipients().add(recipient);

        // Cascade ALL sẽ lưu cả notification và recipient.
        notificationRepository.save(notification);
    }

    private String generateNotificationCode() {
        return "NTF-"
                + UUID.randomUUID()
                .toString()
                .replace("-", "")
                .toUpperCase();
    }

    private String buildNotificationContent(
            VisitRegistration registration) {

        String soldierName =
                registration.getSoldier().getFullName();

        String unitName =
                registration.getSoldier().getUnit().getUnitName();

        return "Có đăng ký thăm khách mới đã được gửi thành công.\n"
                + "Mã đăng ký: " + registration.getRegistrationCode() + "\n"
                + "Quân nhân: " + soldierName + "\n"
                + "Đơn vị: " + unitName + "\n"
                + "Ngày thăm: " + registration.getVisitDate() + "\n"
                + "Thời gian dự kiến: "
                + registration.getExpectedArrivalTime()
                + " - "
                + registration.getExpectedDepartureTime()
                + "\n"
                + "Đề nghị trực ban kiểm tra thông tin đăng ký "
                + "và thông báo cho đơn vị liên quan.";
    }

    private Map<String, Object> buildMetadata(
            VisitRegistration registration,
            OrganizationUnit soldierUnit) {

        Map<String, Object> metadata = new HashMap<>();

        metadata.put(
                "registrationCode",
                registration.getRegistrationCode()
        );

        metadata.put(
                "soldierName",
                registration.getSoldier().getFullName()
        );

        metadata.put(
                "soldierUnitId",
                soldierUnit.getId().toString()
        );

        metadata.put(
                "soldierUnitCode",
                soldierUnit.getUnitCode()
        );

        metadata.put(
                "soldierUnitName",
                soldierUnit.getUnitName()
        );

        metadata.put(
                "visitDate",
                registration.getVisitDate().toString()
        );

        metadata.put(
                "expectedArrivalTime",
                registration.getExpectedArrivalTime().toString()
        );

        metadata.put(
                "expectedDepartureTime",
                registration.getExpectedDepartureTime().toString()
        );

        return metadata;
    }
}
