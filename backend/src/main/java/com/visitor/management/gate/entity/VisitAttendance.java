
package com.visitor.management.gate.entity;

import com.visitor.management.registration.entity.RegistrationParticipant;
import com.visitor.management.registration.entity.VisitRegistration;
import com.visitor.management.user.entity.User;

import jakarta.persistence.*;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "visit_attendances")
@Getter
@Setter
@NoArgsConstructor
public class VisitAttendance {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    // Đăng ký thăm khách
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "registration_id", nullable = false)
    private VisitRegistration registration;

    // Người tham gia đăng ký
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "participant_id", nullable = false, unique = true)
    private RegistrationParticipant participant;

    // Trạng thái tiếp nhận
    @Column(nullable = false, length = 30)
    private String status = "CHECKED_IN";

    // Thông tin xác nhận vào cổng
    @Column(name = "checked_in_at", nullable = false)
    private OffsetDateTime checkedInAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "checked_in_by", nullable = false)
    private User checkedInBy;

    // Thông tin đơn vị xác nhận thân nhân đã rời khỏi đơn vị
    @Column(name = "unit_exit_confirmed_at")
    private OffsetDateTime unitExitConfirmedAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "unit_exit_confirmed_by")
    private User unitExitConfirmedBy;

    // Thông tin cổng chính xác nhận thân nhân đã ra khỏi cổng
    @Column(name = "gate_exit_confirmed_at")
    private OffsetDateTime gateExitConfirmedAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "gate_exit_confirmed_by")
    private User gateExitConfirmedBy;

    // Ghi chú
    @Column(length = 500)
    private String notes;

    // Thời gian tạo và cập nhật
    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        OffsetDateTime now = OffsetDateTime.now();

        if (id == null) {
            id = UUID.randomUUID();
        }

        if (status == null || status.isBlank()) {
            status = "CHECKED_IN";
        }

        if (checkedInAt == null) {
            checkedInAt = now;
        }

        if (createdAt == null) {
            createdAt = now;
        }

        if (updatedAt == null) {
            updatedAt = now;
        }
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = OffsetDateTime.now();
    }
}
