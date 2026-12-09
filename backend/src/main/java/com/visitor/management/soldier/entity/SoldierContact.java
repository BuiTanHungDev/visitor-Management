
package com.visitor.management.soldier.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.Instant;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(
    name = "soldier_contacts",
    indexes = {
        @Index(
            name = "idx_soldier_contacts_soldier",
            columnList = "soldier_id"
        ),
        @Index(
            name = "idx_soldier_contacts_phone",
            columnList = "phone_number"
        )
    }
)
public class SoldierContact {

    @Id
    @Column(name = "id", nullable = false)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
        name = "soldier_id",
        nullable = false,
        foreignKey = @ForeignKey(
            name = "fk_soldier_contacts_soldier"
        )
    )
    private Soldier soldier;

    @Column(name = "contact_type", length = 30)
    private String contactType;

    @Column(name = "contact_name", length = 150)
    private String contactName;

    @Column(name = "phone_number", nullable = false, length = 30)
    private String phoneNumber;

    @Column(name = "notes", columnDefinition = "TEXT")
    private String notes;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;
}
