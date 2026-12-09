-- =============================================
-- V28: Add Soldier Create Permission
-- =============================================

-- 1. Tạo quyền thêm quân nhân
INSERT INTO permissions (
    id,
    code,
    name,
    module,
    description
)
SELECT
    gen_random_uuid(),
    'SOLDIER_CREATE',
    'Thêm quân nhân',
    'SOLDIER',
    'Cho phép tạo hồ sơ quân nhân mới'
WHERE NOT EXISTS (
    SELECT 1
    FROM permissions
    WHERE code = 'SOLDIER_CREATE'
);

-- 2. Gán quyền tạo quân nhân cho ADMIN
INSERT INTO role_permissions (
    role_id,
    permission_id
)
SELECT
    r.id,
    p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.code = 'ADMIN'
  AND p.code = 'SOLDIER_CREATE'
  AND NOT EXISTS (
      SELECT 1
      FROM role_permissions rp
      WHERE rp.role_id = r.id
        AND rp.permission_id = p.id
  );

-- 3. Gán quyền tạo quân nhân cho SOLDIER_EDITOR
INSERT INTO role_permissions (
    role_id,
    permission_id
)
SELECT
    r.id,
    p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.code = 'SOLDIER_EDITOR'
  AND p.code IN (
      'SOLDIER_VIEW',
      'SOLDIER_UPDATE',
      'SOLDIER_CREATE'
  )
  AND NOT EXISTS (
      SELECT 1
      FROM role_permissions rp
      WHERE rp.role_id = r.id
        AND rp.permission_id = p.id
  );