
-- =====================================================
-- V20: ADD DUTY OFFICER ROLE
-- Bổ sung vai trò cán bộ trực ban
-- =====================================================

-- 1. Tạo vai trò DUTY_OFFICER
INSERT INTO roles (
    id,
    code,
    name,
    description,
    is_system,
    created_at,
    updated_at
)
SELECT
    gen_random_uuid(),
    'DUTY_OFFICER',
    'Cán bộ trực ban',
    'Tiếp nhận thông báo đăng ký thăm khách và theo dõi tình hình thân nhân thăm quân nhân thuộc phạm vi được phân công',
    TRUE,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
WHERE NOT EXISTS (
    SELECT 1
    FROM roles
    WHERE code = 'DUTY_OFFICER'
);

-- 2. Gán các quyền cần thiết cho DUTY_OFFICER
INSERT INTO role_permissions (
    role_id,
    permission_id
)
SELECT
    r.id,
    p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.code = 'DUTY_OFFICER'
  AND p.code IN (
      'NOTIFICATION_VIEW',
      'REGISTRATION_VIEW',
      'ORGANIZATION_VIEW',
      'SOLDIER_VIEW',
      'VISITOR_VIEW'
  )
  AND NOT EXISTS (
      SELECT 1
      FROM role_permissions existing
      WHERE existing.role_id = r.id
        AND existing.permission_id = p.id
  );

-- 3. Thu hồi quyền UNIT_EXIT_CONFIRM khỏi COORDINATOR
DELETE FROM role_permissions rp
USING roles r, permissions p
WHERE rp.role_id = r.id
  AND rp.permission_id = p.id
  AND r.code = 'COORDINATOR'
  AND p.code = 'UNIT_EXIT_CONFIRM';

-- =====================================================
-- END V20
-- =====================================================
