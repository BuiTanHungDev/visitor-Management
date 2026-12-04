-- =====================================================
-- V24: Bổ sung thông tin cán bộ tiếp nhận hồ sơ
-- =====================================================

-- 1. Người tiếp nhận hồ sơ
ALTER TABLE visit_registrations
ADD COLUMN reviewed_by_user_id UUID;

-- 2. Thời điểm tiếp nhận hồ sơ
ALTER TABLE visit_registrations
ADD COLUMN reviewed_at TIMESTAMPTZ;

-- 3. Khóa ngoại liên kết với tài khoản cán bộ
ALTER TABLE visit_registrations
ADD CONSTRAINT fk_visit_registrations_reviewed_by
FOREIGN KEY (reviewed_by_user_id)
REFERENCES users(id)
ON DELETE SET NULL;

-- 4. Index phục vụ tra cứu hồ sơ theo cán bộ tiếp nhận
CREATE INDEX idx_visit_registrations_reviewed_by
ON visit_registrations(reviewed_by_user_id);