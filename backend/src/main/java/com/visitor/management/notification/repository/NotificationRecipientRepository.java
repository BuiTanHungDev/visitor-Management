package com.visitor.management.notification.repository;

import com.visitor.management.notification.entity.NotificationRecipient;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface NotificationRecipientRepository
        extends JpaRepository<NotificationRecipient, UUID> {

    /**
     * Danh sách thông báo đã được gửi đến tài khoản.
     * Sắp xếp mới nhất lên trước.
     */
    List<NotificationRecipient>
    findAllByUser_IdAndDeliveryChannelAndDeliveryStatusOrderByNotification_CreatedAtDesc(
            UUID userId,
            String deliveryChannel,
            String deliveryStatus
    );

    /**
     * Đếm thông báo chưa đọc của tài khoản.
     */
    long countByUser_IdAndDeliveryChannelAndDeliveryStatusAndReadAtIsNull(
            UUID userId,
            String deliveryChannel,
            String deliveryStatus
    );

    /**
     * Tìm một thông báo thuộc đúng tài khoản đang đăng nhập.
     */
    Optional<NotificationRecipient>
    findByIdAndUser_IdAndDeliveryChannelAndDeliveryStatus(
            UUID id,
            UUID userId,
            String deliveryChannel,
            String deliveryStatus
    );

    /**
     * Lấy tất cả thông báo chưa đọc của tài khoản.
     */
    List<NotificationRecipient>
    findAllByUser_IdAndDeliveryChannelAndDeliveryStatusAndReadAtIsNull(
            UUID userId,
            String deliveryChannel,
            String deliveryStatus
    );
}