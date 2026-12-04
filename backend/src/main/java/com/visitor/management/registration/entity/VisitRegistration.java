
package com.visitor.management.registration.entity;

import com.visitor.management.soldier.entity.Soldier;
import com.visitor.management.user.entity.User;
import com.visitor.management.visitor.entity.Visitor;

import jakarta.persistence.*;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "visit_registrations", indexes = {
        @Index(name = "idx_visit_registrations_soldier", columnList = "soldier_id"),
        @Index(name = "idx_visit_registrations_registrant", columnList = "registrant_visitor_id"),
        @Index(name = "idx_visit_registrations_date_status", columnList = "visit_date, status"),
        @Index(name = "idx_visit_registrations_created_by", columnList = "created_by_user_id")
})
public class VisitRegistration {

    @Id
    @Column(name = "id", nullable = false)
    private UUID id;

    @Column(name = "registration_code", nullable = false, unique = true, length = 50)
    private String registrationCode;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "soldier_id", nullable = false)
    private Soldier soldier;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "registrant_visitor_id", nullable = false)
    private Visitor registrantVisitor;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by_user_id")
    private User createdBy;

    @Column(name = "registration_channel", nullable = false, length = 20)
    private String registrationChannel;

    @Column(name = "visit_date", nullable = false)
    private LocalDate visitDate;

    @Column(name = "expected_arrival_time", nullable = false)
    private LocalTime expectedArrivalTime;

    @Column(name = "expected_departure_time", nullable = false)
    private LocalTime expectedDepartureTime;

    @Column(name = "purpose", length = 500)
    private String purpose;

    @Column(name = "notes", columnDefinition = "TEXT")
    private String notes;

    @Column(name = "qr_token", length = 100)
    private String qrToken;

    @Column(name = "status", nullable = false, length = 20)
    private String status = "DRAFT";
    // Cán bộ tiếp nhận hồ sơ đăng ký
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reviewed_by_user_id")
    private User reviewedBy;

    @Column(name = "reviewed_at")
    private Instant reviewedAt;
    // Cán bộ đăng ký xác minh hồ sơ
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "verified_by_user_id")
    private User verifiedBy;

    @Column(name = "verified_at")
    private Instant verifiedAt;

    @Column(name = "verification_notes", columnDefinition = "TEXT")
    private String verificationNotes;

    // Chỉ huy hoặc người được phân quyền phê duyệt
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "approved_by_user_id")
    private User approvedBy;

    @Column(name = "approved_at")
    private Instant approvedAt;

    @Column(name = "approval_notes", columnDefinition = "TEXT")
    private String approvalNotes;
    // Cán bộ trả hồ sơ yêu cầu bổ sung, chỉnh sửa
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "returned_by_user_id")
    private User returnedBy;

    @Column(name = "returned_at")
    private Instant returnedAt;
    // Lý do trả hồ sơ để thân nhân chỉnh sửa
    @Column(name = "return_reason", columnDefinition = "TEXT")
    private String returnReason;

    // Thông tin người từ chối đăng ký
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "rejected_by_user_id")
    private User rejectedBy;

    @Column(name = "rejected_at")
    private Instant rejectedAt;

    // Lý do từ chối đăng ký
    @Column(name = "rejection_reason", columnDefinition = "TEXT")
    private String rejectionReason;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @OneToMany(mappedBy = "registration", cascade = CascadeType.ALL, orphanRemoval = true)
    private Set<RegistrationParticipant> participants = new HashSet<>();

    @PrePersist
    protected void onCreate() {
        if (id == null) {
            id = UUID.randomUUID();
        }
    }

    public void addParticipant(RegistrationParticipant participant) {
        participants.add(participant);
        participant.setRegistration(this);
    }

    public void removeParticipant(RegistrationParticipant participant) {
        participants.remove(participant);
        participant.setRegistration(null);
    }
}
