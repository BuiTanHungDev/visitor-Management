package com.visitor.management.notification.service;

import com.visitor.management.notification.dto.NotificationResponse;
import com.visitor.management.notification.entity.Notification;
import com.visitor.management.notification.entity.NotificationRecipient;
import com.visitor.management.notification.repository.NotificationRecipientRepository;
import com.visitor.management.user.entity.User;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class NotificationInboxService {

    private static final String CHANNEL_IN_APP = "IN_APP";
    private static final String DELIVERY_STATUS_DELIVERED = "DELIVERED";

    private final NotificationRecipientRepository recipientRepository;

    /**
     * Lấy danh sách thông báo của tài khoản đang đăng nhập.
     */
    public List<NotificationResponse> getMyNotifications(User currentUser) {

        UUID userId = getCurrentUserId(currentUser);

        return recipientRepository
                .findAllByUser_IdAndDeliveryChannelAndDeliveryStatusOrderByNotification_CreatedAtDesc(
                        userId,
                        CHANNEL_IN_APP,
                        DELIVERY_STATUS_DELIVERED
                )
                .stream()
                .map(this::toResponse)
                .toList();
    }

    /**
     * Đếm số thông báo chưa đọc.
     */
    public long getUnreadCount(User currentUser) {

        UUID userId = getCurrentUserId(currentUser);

        return recipientRepository
                .countByUser_IdAndDeliveryChannelAndDeliveryStatusAndReadAtIsNull(
                        userId,
                        CHANNEL_IN_APP,
                        DELIVERY_STATUS_DELIVERED
                );
    }

    /**
     * Đánh dấu một thông báo đã đọc.
     *
     * Chỉ cập nhật thông báo thuộc tài khoản đang đăng nhập.
     */
    @Transactional
    public void markAsRead(UUID recipientId, User currentUser) {

        UUID userId = getCurrentUserId(currentUser);

        NotificationRecipient recipient = recipientRepository
                .findByIdAndUser_IdAndDeliveryChannelAndDeliveryStatus(
                        recipientId,
                        userId,
                        CHANNEL_IN_APP,
                        DELIVERY_STATUS_DELIVERED
                )
                .orElseThrow(() -> new IllegalArgumentException(
                        "Không tìm thấy thông báo hoặc bạn không có quyền truy cập."
                ));

        if (recipient.getReadAt() == null) {
            recipient.setReadAt(Instant.now());
            recipientRepository.save(recipient);
        }
    }

    /**
     * Đánh dấu tất cả thông báo chưa đọc thành đã đọc.
     */
    @Transactional
    public int markAllAsRead(User currentUser) {

        UUID userId = getCurrentUserId(currentUser);

        List<NotificationRecipient> unreadNotifications =
                recipientRepository
                        .findAllByUser_IdAndDeliveryChannelAndDeliveryStatusAndReadAtIsNull(
                                userId,
                                CHANNEL_IN_APP,
                                DELIVERY_STATUS_DELIVERED
                        );

        if (unreadNotifications.isEmpty()) {
            return 0;
        }

        Instant now = Instant.now();

        unreadNotifications.forEach(
                recipient -> recipient.setReadAt(now)
        );

        recipientRepository.saveAll(unreadNotifications);

        return unreadNotifications.size();
    }

    /**
     * Chuyển entity sang DTO.
     */
    private NotificationResponse toResponse(
            NotificationRecipient recipient) {

        Notification notification = recipient.getNotification();

        return new NotificationResponse(
                recipient.getId(),
                notification.getId(),
                notification.getNotificationCode(),
                notification.getTitle(),
                notification.getContent(),
                notification.getNotificationType(),
                notification.getReferenceType(),
                notification.getReferenceId(),
                notification.getMetadata(),
                notification.getCreatedAt(),
                notification.getExpiresAt(),
                recipient.getReadAt(),
                recipient.getReadAt() != null
        );
    }

    /**
     * Kiểm tra tài khoản đăng nhập.
     */
    private UUID getCurrentUserId(User currentUser) {

        if (currentUser == null || currentUser.getId() == null) {
            throw new IllegalArgumentException(
                    "Không xác định được tài khoản đang đăng nhập."
            );
        }

        return currentUser.getId();
    }
}