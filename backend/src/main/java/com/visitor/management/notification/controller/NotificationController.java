package com.visitor.management.notification.controller;

import com.visitor.management.notification.dto.NotificationResponse;
import com.visitor.management.notification.service.NotificationInboxService;
import com.visitor.management.user.entity.User;

import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationInboxService notificationInboxService;

    /**
     * Lấy danh sách thông báo của tài khoản đang đăng nhập.
     */
    @GetMapping
    public ResponseEntity<List<NotificationResponse>> getMyNotifications(
            @AuthenticationPrincipal User currentUser) {

        return ResponseEntity.ok(
                notificationInboxService.getMyNotifications(currentUser)
        );
    }

    /**
     * Đếm số thông báo chưa đọc.
     */
    @GetMapping("/unread-count")
    public ResponseEntity<Map<String, Long>> getUnreadCount(
            @AuthenticationPrincipal User currentUser) {

        long unreadCount =
                notificationInboxService.getUnreadCount(currentUser);

        return ResponseEntity.ok(
                Map.of("unreadCount", unreadCount)
        );
    }

    /**
     * Đánh dấu một thông báo đã đọc.
     */
    @PatchMapping("/{id}/read")
    public ResponseEntity<Void> markAsRead(
            @PathVariable UUID id,
            @AuthenticationPrincipal User currentUser) {

        notificationInboxService.markAsRead(id, currentUser);

        return ResponseEntity.noContent().build();
    }

    /**
     * Đánh dấu tất cả thông báo đã đọc.
     */
    @PatchMapping("/read-all")
    public ResponseEntity<Map<String, Integer>> markAllAsRead(
            @AuthenticationPrincipal User currentUser) {

        int updatedCount =
                notificationInboxService.markAllAsRead(currentUser);

        return ResponseEntity.ok(
                Map.of("updatedCount", updatedCount)
        );
    }
}