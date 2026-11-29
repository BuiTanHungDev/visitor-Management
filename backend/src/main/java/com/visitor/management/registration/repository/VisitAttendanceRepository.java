
package com.visitor.management.registration.repository;

import com.visitor.management.registration.entity.VisitAttendance;

import org.springframework.data.jpa.repository.JpaRepository;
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
}
