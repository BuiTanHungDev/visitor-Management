
-- =============================================
-- V14: Update registration participants
-- Add snapshot information for each participant
-- =============================================

-- 1. Cho phép người đi cùng không có tài khoản
ALTER TABLE registration_participants
    ALTER COLUMN visitor_id DROP NOT NULL;

-- 2. Bổ sung thông tin người tham gia
ALTER TABLE registration_participants
    ADD COLUMN full_name VARCHAR(150),
    ADD COLUMN date_of_birth DATE,
    ADD COLUMN identity_document_type VARCHAR(30),
    ADD COLUMN identity_document_number VARCHAR(50),
    ADD COLUMN relationship_type VARCHAR(50),
    ADD COLUMN phone VARCHAR(20);

-- 3. Sao chép thông tin từ hồ sơ thân nhân hiện tại
UPDATE registration_participants rp
SET
    full_name = v.full_name,
    date_of_birth = v.date_of_birth,
    identity_document_type = v.identity_document_type,
    identity_document_number = v.identity_document_number,
    phone = v.phone
FROM visitors v
WHERE rp.visitor_id = v.id;

-- 4. Bắt buộc phải có họ tên
ALTER TABLE registration_participants
    ALTER COLUMN full_name SET NOT NULL;

-- 5. Tạo chỉ mục số giấy tờ
CREATE INDEX idx_registration_participants_identity
    ON registration_participants(identity_document_number);
