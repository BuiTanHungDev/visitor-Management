-- =====================================================
-- V21: Bổ sung thông tin kiểm tra và phê duyệt đăng ký
-- =====================================================

-- 1. Người xác nhận hồ sơ
ALTER TABLE visit_registrations
ADD COLUMN verified_by_user_id UUID;

ALTER TABLE visit_registrations
ADD COLUMN verified_at TIMESTAMPTZ;

ALTER TABLE visit_registrations
ADD COLUMN verification_notes TEXT;


-- 2. Người phê duyệt hồ sơ
ALTER TABLE visit_registrations
ADD COLUMN approved_by_user_id UUID;

ALTER TABLE visit_registrations
ADD COLUMN approved_at TIMESTAMPTZ;

ALTER TABLE visit_registrations
ADD COLUMN approval_notes TEXT;


-- 3. Lý do trả lại hoặc từ chối
ALTER TABLE visit_registrations
ADD COLUMN return_reason TEXT;

ALTER TABLE visit_registrations
ADD COLUMN rejection_reason TEXT;


-- 4. Khóa ngoại người xác nhận
ALTER TABLE visit_registrations
ADD CONSTRAINT fk_visit_registrations_verified_by
FOREIGN KEY (verified_by_user_id)
REFERENCES users(id)
ON DELETE SET NULL;


-- 5. Khóa ngoại người phê duyệt
ALTER TABLE visit_registrations
ADD CONSTRAINT fk_visit_registrations_approved_by
FOREIGN KEY (approved_by_user_id)
REFERENCES users(id)
ON DELETE SET NULL;


-- 6. Bổ sung trạng thái VERIFIED vào danh sách hợp lệ
ALTER TABLE visit_registrations
DROP CONSTRAINT chk_visit_registration_status;

ALTER TABLE visit_registrations
ADD CONSTRAINT chk_visit_registration_status
CHECK (
    status IN (
        'DRAFT',
        'SUBMITTED',
        'UNDER_REVIEW',
        'RETURNED',
        'VERIFIED',
        'REJECTED',
        'APPROVED',
        'COORDINATING',
        'READY_FOR_VISIT',
        'CANCELLED'
    )
);


-- 7. Index hỗ trợ truy vấn hồ sơ chờ xử lý
CREATE INDEX idx_visit_registrations_review_status
ON visit_registrations(status, created_at);

-- 8. Index hỗ trợ truy vấn hồ sơ theo người phê duyệt
CREATE INDEX idx_visit_registrations_approved_by
ON visit_registrations(approved_by_user_id);