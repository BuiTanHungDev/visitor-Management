
package com.visitor.management.registration.repository;

import com.visitor.management.registration.entity.RegistrationParticipant;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface RegistrationParticipantRepository
        extends JpaRepository<RegistrationParticipant, UUID> {

    List<RegistrationParticipant>
    findByRegistration_Id(UUID registrationId);

    boolean existsByRegistration_IdAndVisitor_Id(
            UUID registrationId,
            UUID visitorId
    );

    long countByRegistration_IdAndStatus(
            UUID registrationId,
            String status
    );

    boolean existsByRegistration_IdAndRepresentativeTrueAndStatus(
            UUID registrationId,
            String status
    );
}
