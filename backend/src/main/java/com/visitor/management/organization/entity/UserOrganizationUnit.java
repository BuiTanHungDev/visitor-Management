
package com.visitor.management.organization.entity;

import com.visitor.management.user.entity.User;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.UUID;

@Entity
@Table(
    name = "user_organization_units",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uq_uou_user_organization",
            columnNames = {"user_id", "organization_unit_id"}
        )
    },
    indexes = {
        @Index(
            name = "idx_uou_user_status",
            columnList = "user_id, status"
        ),
        @Index(
            name = "idx_uou_organization_status",
            columnList = "organization_unit_id, status"
        )
    }
)
@Getter
@Setter
@NoArgsConstructor
public class UserOrganizationUnit {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "organization_unit_id", nullable = false)
    private OrganizationUnit organizationUnit;

    @Column(nullable = false, length = 20)
    private String status = "ACTIVE";

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        OffsetDateTime now = OffsetDateTime.now(
            ZoneId.of("Asia/Ho_Chi_Minh")
        );

        if (createdAt == null) {
            createdAt = now;
        }

        updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = OffsetDateTime.now(
            ZoneId.of("Asia/Ho_Chi_Minh")
        );
    }
}
