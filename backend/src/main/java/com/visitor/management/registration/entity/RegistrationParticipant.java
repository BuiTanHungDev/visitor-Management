
package com.visitor.management.registration.entity;

import com.visitor.management.visitor.entity.Visitor;

import jakarta.persistence.*;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(
    name = "registration_participants",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_registration_participant",
            columnNames = {
                "registration_id",
                "visitor_id"
            }
        )
    },
    indexes = {
        @Index(
            name = "idx_registration_participants_registration",
            columnList = "registration_id"
        ),
        @Index(
            name = "idx_registration_participants_visitor",
            columnList = "visitor_id"
        ),
        @Index(
            name = "idx_registration_participants_status",
            columnList = "status"
        ),
        @Index(
            name = "idx_registration_participants_identity",
            columnList = "identity_document_number"
        )
    }
)
public class RegistrationParticipant {

    @Id
    @Column(name = "id", nullable = false)
    private UUID id;

    /**
     * Đăng ký thăm khách tương ứng.
     */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
        name = "registration_id",
        nullable = false
    )
    private VisitRegistration registration;

    /**
     * Liên kết hồ sơ thân nhân nếu người tham gia có tài khoản.
     * NULL đối với người đi cùng không có tài khoản.
     */
    @ManyToOne(fetch = FetchType.LAZY, optional = true)
    @JoinColumn(
        name = "visitor_id",
        nullable = true
    )
    private Visitor visitor;

    /**
     * Họ và tên người tham gia.
     * Lưu bản chụp tại thời điểm đăng ký.
     */
    @Column(
        name = "full_name",
        nullable = false,
        length = 150
    )
    private String fullName;

    /**
     * Ngày sinh.
     * Cho phép NULL để bảo toàn dữ liệu đăng ký cũ.
     */
    @Column(name = "date_of_birth")
    private LocalDate dateOfBirth;

    /**
     * Loại giấy tờ tùy thân: CCCD, CMND, PASSPORT...
     * Cho phép NULL đối với dữ liệu cũ.
     */
    @Column(
        name = "identity_document_type",
        length = 30
    )
    private String identityDocumentType;

    /**
     * Số căn cước công dân hoặc giấy tờ tùy thân.
     * Cho phép NULL đối với dữ liệu cũ.
     */
    @Column(
        name = "identity_document_number",
        length = 50
    )
    private String identityDocumentNumber;

    /**
     * Mối quan hệ với quân nhân được thăm.
     * Cho phép NULL đối với dữ liệu cũ.
     */
    @Column(
        name = "relationship_type",
        length = 50
    )
    private String relationshipType;

    /**
     * Số điện thoại liên hệ.
     */
    @Column(name = "phone", length = 20)
    private String phone;

    /**
     * Xác định người đại diện đăng ký.
     */
    @Column(
        name = "is_representative",
        nullable = false
    )
    private Boolean representative = false;

    /**
     * Trạng thái người tham gia.
     */
    @Column(
        name = "status",
        nullable = false,
        length = 20
    )
    private String status = "ACTIVE";

    /**
     * Ghi chú bổ sung.
     */
    @Column(name = "notes", length = 255)
    private String notes;

    @CreationTimestamp
    @Column(
        name = "created_at",
        nullable = false,
        updatable = false
    )
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    protected void onCreate() {
        if (id == null) {
            id = UUID.randomUUID();
        }
    }
}
