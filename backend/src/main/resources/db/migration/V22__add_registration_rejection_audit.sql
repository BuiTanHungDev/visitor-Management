-- =====================================================
-- V22: Bổ sung thông tin người từ chối và thời điểm từ chối
-- =====================================================

-- 1. Người thực hiện từ chối đăng ký
ALTER TABLE visit_registrations
ADD COLUMN rejected_by_user_id UUID;

-- 2. Thời điểm từ chối đăng ký
ALTER TABLE visit_registrations
ADD COLUMN rejected_at TIMESTAMPTZ;

-- 3. Khóa ngoại người từ chối
ALTER TABLE visit_registrations
ADD CONSTRAINT fk_visit_registrations_rejected_by
FOREIGN KEY (rejected_by_user_id)
REFERENCES users(id)
ON DELETE SET NULL;