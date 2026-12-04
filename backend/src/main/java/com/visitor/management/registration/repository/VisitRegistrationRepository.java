
package com.visitor.management.registration.repository;

import com.visitor.management.registration.entity.VisitRegistration;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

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

        /**
         * Lấy danh sách đăng ký theo nhiều trạng thái,
         * sắp xếp hồ sơ cũ trước để xử lý lần lượt.
         */
        List<VisitRegistration> findByStatusInOrderByCreatedAtAsc(
                        List<String> statuses);

        /**
         * Lấy toàn bộ hồ sơ đăng ký, mới nhất trước.
         */
        List<VisitRegistration> findAllByOrderByCreatedAtDesc();

        /**
         * Lấy danh sách hồ sơ theo một trạng thái,
         * sắp xếp hồ sơ cũ trước để xử lý lần lượt.
         */
        List<VisitRegistration> findByStatusOrderByCreatedAtAsc(
                        String status);

}
