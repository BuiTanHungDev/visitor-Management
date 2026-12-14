
package com.visitor.management.gate.repository;

import com.visitor.management.gate.entity.VisitAttendance;
import com.visitor.management.registration.entity.VisitRegistration;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.Collection;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface VisitAttendanceRepository
                extends JpaRepository<VisitAttendance, UUID> {

        /**
         * Tìm thông tin điểm danh theo người tham gia đăng ký.
         */
        Optional<VisitAttendance> findByParticipant_Id(UUID participantId);

        /**
         * Kiểm tra người tham gia đã được ghi nhận điểm danh hay chưa.
         */
        boolean existsByParticipant_Id(UUID participantId);

        /**
         * Lấy danh sách điểm danh của một lượt đăng ký.
         */
        List<VisitAttendance> findByRegistration_IdOrderByCheckedInAtAsc(
                        UUID registrationId);

        /**
         * Lấy danh sách điểm danh theo trạng thái trong một lượt đăng ký.
         */
        List<VisitAttendance> findByRegistration_IdAndStatusOrderByCheckedInAtAsc(
                        UUID registrationId,
                        String status);

        /**
         * Lấy và khóa các bản ghi điểm danh của một lượt đăng ký
         * trong quá trình Checkout toàn nhóm.
         */
        @Lock(LockModeType.PESSIMISTIC_WRITE)
        @Query("""
                        SELECT attendance
                        FROM VisitAttendance attendance
                        WHERE attendance.registration.id = :registrationId
                        ORDER BY attendance.checkedInAt ASC
                        """)
        List<VisitAttendance> findByRegistrationIdForCheckout(
                        @Param("registrationId") UUID registrationId);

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

        /**
         * Lấy toàn bộ dữ liệu điểm danh thuộc các lượt đăng ký
         * phục vụ báo cáo Gate Tracking.
         */

        /**
         * Lấy toàn bộ dữ liệu điểm danh thuộc các lượt đăng ký
         * phục vụ Coordinator theo dõi.
         */

        @EntityGraph(attributePaths = {
                        "participant",
                        "participant.visitor",
                        "checkedInBy",
                        "gateExitConfirmedBy"
        })
        List<VisitAttendance> findByRegistration_IdIn(
                        Collection<UUID> registrationIds);

}
