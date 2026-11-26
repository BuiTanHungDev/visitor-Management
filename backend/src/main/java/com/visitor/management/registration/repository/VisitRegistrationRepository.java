
package com.visitor.management.registration.repository;

import com.visitor.management.registration.entity.VisitRegistration;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.Optional;

public interface VisitRegistrationRepository
                extends JpaRepository<VisitRegistration, UUID> {

        Optional<VisitRegistration> findByRegistrationCode(
                        String registrationCode);

        boolean existsByQrToken(String qrToken);

        Optional<VisitRegistration> findByIdAndRegistrantVisitor_Id(
                        UUID registrationId,
                        UUID visitorId);

        boolean existsByRegistrationCode(String registrationCode);

        Optional<VisitRegistration> findByQrToken(String qrToken);

        List<VisitRegistration> findByRegistrantVisitor_IdOrderByCreatedAtDesc(
                        UUID visitorId);

        List<VisitRegistration> findBySoldier_IdOrderByVisitDateDesc(
                        UUID soldierId);

        List<VisitRegistration> findByVisitDateAndStatusOrderByExpectedArrivalTimeAsc(
                        LocalDate visitDate,
                        String status);

        List<VisitRegistration> findByRegistrantVisitor_IdAndStatusOrderByCreatedAtDesc(
                        UUID visitorId,
                        String status);

}
