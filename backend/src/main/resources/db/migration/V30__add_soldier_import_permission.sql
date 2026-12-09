
-- =============================================
-- V30: Add Soldier Import Permission
-- =============================================

-- 1. Tạo quyền nhập Excel
INSERT INTO permissions (
    id,
    code,
    name,
    module,
    description
)
SELECT
    gen_random_uuid(),
    'SOLDIER_IMPORT',
    'Nhập dữ liệu quân nhân',
    'SOLDIER',
    'Cho phép nhập hồ sơ quân nhân và thông tin thân nhân từ Excel'
WHERE NOT EXISTS (
    SELECT 1
    FROM permissions
    WHERE code = 'SOLDIER_IMPORT'
);

-- 2. Gán quyền nhập Excel cho ADMIN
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
  AND p.code = 'SOLDIER_IMPORT'
  AND NOT EXISTS (
      SELECT 1
      FROM role_permissions rp
      WHERE rp.role_id = r.id
        AND rp.permission_id = p.id
  );

-- 3. Gán quyền nhập Excel cho SOLDIER_EDITOR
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
  AND p.code = 'SOLDIER_IMPORT'
  AND NOT EXISTS (
      SELECT 1
      FROM role_permissions rp
      WHERE rp.role_id = r.id
        AND rp.permission_id = p.id
  );
