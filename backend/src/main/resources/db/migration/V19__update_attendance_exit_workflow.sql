
-- =========================================================
-- V19: Update attendance exit workflow
-- Chỉ cần cán bộ cổng chính xác nhận thân nhân ra khỏi cổng.
-- Không còn yêu cầu đơn vị xác nhận rời khỏi đơn vị.
-- =========================================================

-- Xóa ràng buộc cũ yêu cầu cả đơn vị và cổng xác nhận.
ALTER TABLE visit_attendances
    DROP CONSTRAINT chk_visit_attendances_completed;

-- Chỉ yêu cầu có đủ thời gian và người xác nhận ra cổng
-- khi trạng thái chuyển thành COMPLETED.
ALTER TABLE visit_attendances
    ADD CONSTRAINT chk_visit_attendances_completed
    CHECK (
        status <> 'COMPLETED'
        OR (
            gate_exit_confirmed_at IS NOT NULL
            AND gate_exit_confirmed_by IS NOT NULL
        )
    );
