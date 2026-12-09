
package com.visitor.management.soldier.entity;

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
    name = "soldier_personal_details",
    indexes = {
        @Index(
            name = "idx_soldier_personal_details_soldier",
            columnList = "soldier_id"
        )
    }
)
public class SoldierPersonalDetails {

    @Id
    @Column(name = "id", nullable = false)
    private UUID id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
        name = "soldier_id",
        nullable = false,
        unique = true,
        foreignKey = @ForeignKey(
            name = "fk_soldier_personal_details_soldier"
        )
    )
    private Soldier soldier;

    @Column(name = "date_of_birth")
    private LocalDate dateOfBirth;

    @Column(name = "military_specialty", length = 150)
    private String militarySpecialty;

    @Column(name = "education_level", length = 100)
    private String educationLevel;

    @Column(name = "ethnicity", length = 100)
    private String ethnicity;

    @Column(name = "religion", length = 100)
    private String religion;

    @Column(name = "political_status", length = 100)
    private String politicalStatus;

    @Column(name = "health_status", length = 100)
    private String healthStatus;

    @Column(name = "hometown", columnDefinition = "TEXT")
    private String hometown;

    @Column(name = "residence", columnDefinition = "TEXT")
    private String residence;

    @Column(name = "notes", columnDefinition = "TEXT")
    private String notes;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;
}
