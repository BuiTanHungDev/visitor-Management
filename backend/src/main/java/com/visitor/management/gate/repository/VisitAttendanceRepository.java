
package com.visitor.management.gate.repository;

import com.visitor.management.gate.entity.VisitAttendance;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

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
            UUID registrationId
    );

    /**
     * Lấy danh sách điểm danh theo trạng thái trong một lượt đăng ký.
     */
    List<VisitAttendance> findByRegistration_IdAndStatusOrderByCheckedInAtAsc(
            UUID registrationId,
            String status
    );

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
            @Param("registrationId") UUID registrationId
    );
}
