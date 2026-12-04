-- =====================================================
-- V25: Bổ sung thông tin cán bộ trả hồ sơ đăng ký
-- =====================================================

ALTER TABLE visit_registrations
ADD COLUMN returned_by_user_id UUID;

ALTER TABLE visit_registrations
ADD COLUMN returned_at TIMESTAMPTZ;

ALTER TABLE visit_registrations
ADD CONSTRAINT fk_visit_registrations_returned_by
FOREIGN KEY (returned_by_user_id)
REFERENCES users(id)
ON DELETE SET NULL;

CREATE INDEX idx_visit_registrations_returned_by
ON visit_registrations(returned_by_user_id);