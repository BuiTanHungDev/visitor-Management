
-- =============================================
-- V16: Add Attendance Exit Permissions
-- =============================================

-- 1. Tạo quyền xác nhận thân nhân rời đơn vị
INSERT INTO permissions (
    id,
    code,
    name,
    module,
    description
)
SELECT
    gen_random_uuid(),
    'UNIT_EXIT_CONFIRM',
    'Xác nhận thân nhân rời đơn vị',
    'ATTENDANCE',
    'Xác nhận thân nhân đã hoàn thành lượt thăm và rời đơn vị'
WHERE NOT EXISTS (
    SELECT 1
    FROM permissions
    WHERE code = 'UNIT_EXIT_CONFIRM'
);

-- 2. Tạo quyền xác nhận thân nhân ra khỏi cổng chính
INSERT INTO permissions (
    id,
    code,
    name,
    module,
    description
)
SELECT
    gen_random_uuid(),
    'GATE_EXIT_CONFIRM',
    'Xác nhận thân nhân ra khỏi cổng',
    'ATTENDANCE',
    'Xác nhận thân nhân đã thực tế ra khỏi cổng chính'
WHERE NOT EXISTS (
    SELECT 1
    FROM permissions
    WHERE code = 'GATE_EXIT_CONFIRM'
);

-- 3. ADMIN có toàn quyền đối với hai chức năng mới
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.code = 'ADMIN'
  AND p.code IN ('UNIT_EXIT_CONFIRM', 'GATE_EXIT_CONFIRM')
  AND NOT EXISTS (
      SELECT 1
      FROM role_permissions rp
      WHERE rp.role_id = r.id
        AND rp.permission_id = p.id
  );

-- 4. COORDINATOR được xác nhận thân nhân rời đơn vị
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.code = 'COORDINATOR'
  AND p.code = 'UNIT_EXIT_CONFIRM'
  AND NOT EXISTS (
      SELECT 1
      FROM role_permissions rp
      WHERE rp.role_id = r.id
        AND rp.permission_id = p.id
  );

-- 5. GATE_OFFICER được xác nhận thân nhân ra khỏi cổng
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.code = 'GATE_OFFICER'
  AND p.code = 'GATE_EXIT_CONFIRM'
  AND NOT EXISTS (
      SELECT 1
      FROM role_permissions rp
      WHERE rp.role_id = r.id
        AND rp.permission_id = p.id
  );
