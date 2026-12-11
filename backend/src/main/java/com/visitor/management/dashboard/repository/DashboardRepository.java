
package com.visitor.management.dashboard.repository;

import com.visitor.management.registration.entity.VisitRegistration;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Repository
public interface DashboardRepository
        extends JpaRepository<VisitRegistration, UUID> {

    /*
     * Quy tắc lọc dữ liệu:
     *
     * PERSONAL:
     *   Chỉ lấy hồ sơ do thân nhân hiện tại đăng ký.
     *
     * Các scope còn lại:
     *   Chỉ lấy hồ sơ thuộc các đơn vị trong unitIds.
     */

    /**
     * Tổng số hồ sơ đăng ký.
     */
    @Query("""
            SELECT COUNT(r)
            FROM VisitRegistration r
            JOIN r.soldier s
            WHERE r.visitDate BETWEEN :fromDate AND :toDate
              AND (
                    (:scope = 'PERSONAL'
                        AND r.registrantVisitor.id = :visitorId)
                    OR
                    (:scope <> 'PERSONAL'
                        AND s.unit.id IN :unitIds)
              )
            """)
    long countRegistrations(
            @Param("fromDate") LocalDate fromDate,
            @Param("toDate") LocalDate toDate,
            @Param("scope") String scope,
            @Param("unitIds") List<UUID> unitIds,
            @Param("visitorId") UUID visitorId
    );

    /**
     * Tổng số người tham gia ACTIVE.
     */
    @Query("""
            SELECT COUNT(p)
            FROM VisitRegistration r
            JOIN r.soldier s
            JOIN r.participants p
            WHERE r.visitDate BETWEEN :fromDate AND :toDate
              AND p.status = 'ACTIVE'
              AND (
                    (:scope = 'PERSONAL'
                        AND r.registrantVisitor.id = :visitorId)
                    OR
                    (:scope <> 'PERSONAL'
                        AND s.unit.id IN :unitIds)
              )
            """)
    long countActiveParticipants(
            @Param("fromDate") LocalDate fromDate,
            @Param("toDate") LocalDate toDate,
            @Param("scope") String scope,
            @Param("unitIds") List<UUID> unitIds,
            @Param("visitorId") UUID visitorId
    );

    /**
     * Tổng số người đã Check-in.
     * Bao gồm cả người đã Checkout.
     */
    @Query("""
            SELECT COUNT(a)
            FROM com.visitor.management.gate.entity.VisitAttendance a
            JOIN a.registration r
            JOIN r.soldier s
            JOIN a.participant p
            WHERE r.visitDate BETWEEN :fromDate AND :toDate
              AND p.status = 'ACTIVE'
              AND a.status IN ('CHECKED_IN', 'COMPLETED')
              AND (
                    (:scope = 'PERSONAL'
                        AND r.registrantVisitor.id = :visitorId)
                    OR
                    (:scope <> 'PERSONAL'
                        AND s.unit.id IN :unitIds)
              )
            """)
    long countCheckedIn(
            @Param("fromDate") LocalDate fromDate,
            @Param("toDate") LocalDate toDate,
            @Param("scope") String scope,
            @Param("unitIds") List<UUID> unitIds,
            @Param("visitorId") UUID visitorId
    );

    /**
     * Tổng số người đã Checkout.
     */
    @Query("""
            SELECT COUNT(a)
            FROM com.visitor.management.gate.entity.VisitAttendance a
            JOIN a.registration r
            JOIN r.soldier s
            JOIN a.participant p
            WHERE r.visitDate BETWEEN :fromDate AND :toDate
              AND p.status = 'ACTIVE'
              AND a.status = 'COMPLETED'
              AND (
                    (:scope = 'PERSONAL'
                        AND r.registrantVisitor.id = :visitorId)
                    OR
                    (:scope <> 'PERSONAL'
                        AND s.unit.id IN :unitIds)
              )
            """)
    long countCheckedOut(
            @Param("fromDate") LocalDate fromDate,
            @Param("toDate") LocalDate toDate,
            @Param("scope") String scope,
            @Param("unitIds") List<UUID> unitIds,
            @Param("visitorId") UUID visitorId
    );

    /**
     * Số người hiện đang ở trong đơn vị.
     */
    @Query("""
            SELECT COUNT(a)
            FROM com.visitor.management.gate.entity.VisitAttendance a
            JOIN a.registration r
            JOIN r.soldier s
            JOIN a.participant p
            WHERE r.visitDate BETWEEN :fromDate AND :toDate
              AND p.status = 'ACTIVE'
              AND a.status = 'CHECKED_IN'
              AND (
                    (:scope = 'PERSONAL'
                        AND r.registrantVisitor.id = :visitorId)
                    OR
                    (:scope <> 'PERSONAL'
                        AND s.unit.id IN :unitIds)
              )
            """)
    long countCurrentlyInside(
            @Param("fromDate") LocalDate fromDate,
            @Param("toDate") LocalDate toDate,
            @Param("scope") String scope,
            @Param("unitIds") List<UUID> unitIds,
            @Param("visitorId") UUID visitorId
    );

    /**
     * Thống kê hồ sơ theo trạng thái.
     */
    @Query("""
            SELECT r.status, COUNT(r)
            FROM VisitRegistration r
            JOIN r.soldier s
            WHERE r.visitDate BETWEEN :fromDate AND :toDate
              AND (
                    (:scope = 'PERSONAL'
                        AND r.registrantVisitor.id = :visitorId)
                    OR
                    (:scope <> 'PERSONAL'
                        AND s.unit.id IN :unitIds)
              )
            GROUP BY r.status
            ORDER BY r.status
            """)
    List<Object[]> countRegistrationsByStatus(
            @Param("fromDate") LocalDate fromDate,
            @Param("toDate") LocalDate toDate,
            @Param("scope") String scope,
            @Param("unitIds") List<UUID> unitIds,
            @Param("visitorId") UUID visitorId
    );

    /**
     * Thống kê hồ sơ và người tham gia theo ngày thăm.
     */
    @Query("""
            SELECT r.visitDate,
                   COUNT(DISTINCT r.id),
                   COUNT(DISTINCT p.id)
            FROM VisitRegistration r
            JOIN r.soldier s
            LEFT JOIN r.participants p ON p.status = 'ACTIVE'
            WHERE r.visitDate BETWEEN :fromDate AND :toDate
              AND (
                    (:scope = 'PERSONAL'
                        AND r.registrantVisitor.id = :visitorId)
                    OR
                    (:scope <> 'PERSONAL'
                        AND s.unit.id IN :unitIds)
              )
            GROUP BY r.visitDate
            ORDER BY r.visitDate
            """)
    List<Object[]> countDailyRegistrations(
            @Param("fromDate") LocalDate fromDate,
            @Param("toDate") LocalDate toDate,
            @Param("scope") String scope,
            @Param("unitIds") List<UUID> unitIds,
            @Param("visitorId") UUID visitorId
    );

    /**
     * Thống kê hồ sơ theo đơn vị quân nhân.
     *
     * Sử dụng COUNT DISTINCT để tránh nhân số liệu
     * khi một hồ sơ có nhiều người tham gia và attendance.
     */
    @Query("""
            SELECT ou.id,
                   ou.unitCode,
                   ou.unitName,
                   ou.unitType,
                   COUNT(DISTINCT r.id),
                   COUNT(DISTINCT p.id),
                   COUNT(DISTINCT CASE
                       WHEN a.status IN ('CHECKED_IN', 'COMPLETED')
                       THEN a.id
                   END),
                   COUNT(DISTINCT CASE
                       WHEN a.status = 'COMPLETED'
                       THEN a.id
                   END)
            FROM VisitRegistration r
            JOIN r.soldier s
            JOIN s.unit ou
            LEFT JOIN r.participants p ON p.status = 'ACTIVE'
            LEFT JOIN com.visitor.management.gate.entity.VisitAttendance a
                ON a.registration = r
                AND a.participant = p
            WHERE r.visitDate BETWEEN :fromDate AND :toDate
              AND (
                    (:scope = 'PERSONAL'
                        AND r.registrantVisitor.id = :visitorId)
                    OR
                    (:scope <> 'PERSONAL'
                        AND s.unit.id IN :unitIds)
              )
            GROUP BY ou.id, ou.unitCode, ou.unitName, ou.unitType
            ORDER BY COUNT(DISTINCT r.id) DESC
            """)
    List<Object[]> countRegistrationsByOrganization(
            @Param("fromDate") LocalDate fromDate,
            @Param("toDate") LocalDate toDate,
            @Param("scope") String scope,
            @Param("unitIds") List<UUID> unitIds,
            @Param("visitorId") UUID visitorId
    );
}
