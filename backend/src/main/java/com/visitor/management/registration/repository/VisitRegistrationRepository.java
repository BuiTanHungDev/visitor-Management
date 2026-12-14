
package com.visitor.management.registration.repository;

import com.visitor.management.registration.entity.VisitRegistration;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface VisitRegistrationRepository
        extends JpaRepository<VisitRegistration, UUID> {

    Optional<VisitRegistration> findByRegistrationCode(String registrationCode);

    boolean existsByQrToken(String qrToken);

    Optional<VisitRegistration> findByIdAndRegistrantVisitor_Id(
            UUID registrationId,
            UUID visitorId
    );

    boolean existsByRegistrationCode(String registrationCode);

    Optional<VisitRegistration> findByQrToken(String qrToken);

    List<VisitRegistration> findByRegistrantVisitor_IdOrderByCreatedAtDesc(
            UUID visitorId
    );

    List<VisitRegistration> findBySoldier_IdOrderByVisitDateDesc(
            UUID soldierId
    );

    List<VisitRegistration> findByVisitDateAndStatusOrderByExpectedArrivalTimeAsc(
            LocalDate visitDate,
            String status
    );

    List<VisitRegistration> findByRegistrantVisitor_IdAndStatusOrderByCreatedAtDesc(
            UUID visitorId,
            String status
    );

    List<VisitRegistration> findByStatusInOrderByCreatedAtAsc(
            List<String> statuses
    );

    List<VisitRegistration> findAllByOrderByCreatedAtDesc();

    List<VisitRegistration> findByStatusOrderByCreatedAtAsc(
            String status
    );

    List<VisitRegistration> findByVisitDateBetweenAndStatusOrderByVisitDateAscExpectedArrivalTimeAsc(
            LocalDate fromDate,
            LocalDate toDate,
            String status
    );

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
            @Param("toDate") LocalDate toDate
    );

    /**
     * Lấy tất cả đăng ký thăm khách thuộc phạm vi đơn vị
     * mà Coordinator được phân công quản lý.
     *
     * Phạm vi đơn vị đã bao gồm các đơn vị con,
     * được xác định bởi CoordinatorOrganizationScopeService.
     *
     * Không lọc trạng thái để Coordinator có thể theo dõi
     * toàn bộ tiến trình đăng ký.
     */
    @EntityGraph(attributePaths = {
            "soldier",
            "soldier.unit",
            "registrantVisitor",
            "participants",
            "participants.visitor"
    })
    @Query("""
            SELECT DISTINCT r
            FROM VisitRegistration r
            WHERE r.soldier.unit.id IN :unitIds
            ORDER BY r.visitDate DESC,
                     r.expectedArrivalTime ASC,
                     r.createdAt DESC
            """)
    List<VisitRegistration> findAllForCoordinatorByUnitIds(
            @Param("unitIds") Collection<UUID> unitIds
    );

    /**
     * Lấy chi tiết một đăng ký nếu quân nhân thuộc
     * phạm vi đơn vị Coordinator được phép theo dõi.
     */
    @EntityGraph(attributePaths = {
            "soldier",
            "soldier.unit",
            "registrantVisitor",
            "participants",
            "participants.visitor"
    })
    @Query("""
            SELECT DISTINCT r
            FROM VisitRegistration r
            WHERE r.id = :registrationId
              AND r.soldier.unit.id IN :unitIds
            """)
    Optional<VisitRegistration> findCoordinatorDetailByIdAndUnitIds(
            @Param("registrationId") UUID registrationId,
            @Param("unitIds") Collection<UUID> unitIds
    );
}
