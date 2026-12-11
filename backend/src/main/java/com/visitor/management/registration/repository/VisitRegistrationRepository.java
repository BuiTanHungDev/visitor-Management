
package com.visitor.management.registration.repository;

import com.visitor.management.registration.entity.VisitRegistration;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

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

        List<VisitRegistration> findByVisitDateBetweenAndStatusOrderByVisitDateAscExpectedArrivalTimeAsc(
                        LocalDate fromDate,
                        LocalDate toDate,
                        String status);

        /**
         * Lấy các đăng ký trong khoảng ngày phục vụ báo cáo Gate Tracking.
         * Tải trước quân nhân, đơn vị và danh sách người tham gia.
         */
        @EntityGraph(attributePaths = {
                        "soldier",
                        "soldier.unit",
                        "participants",
                        "participants.visitor"
        })
        @Query("""
                        SELECT DISTINCT r
                        FROM VisitRegistration r
                        WHERE r.visitDate BETWEEN :fromDate AND :toDate
                        ORDER BY r.visitDate DESC, r.expectedArrivalTime ASC
                        """)
        List<VisitRegistration> findAllForGateTracking(
                        @Param("fromDate") LocalDate fromDate,
                        @Param("toDate") LocalDate toDate);

}
