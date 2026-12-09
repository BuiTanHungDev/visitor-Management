
-- =============================================
-- V27: Soldier Management Permissions and Roles
-- =============================================

-- 1. Tạo quyền nhập quân nhân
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
    'Nhập danh sách quân nhân',
    'SOLDIER',
    'Cho phép nhập danh sách quân nhân từ file Excel'
WHERE NOT EXISTS (
    SELECT 1
    FROM permissions
    WHERE code = 'SOLDIER_IMPORT'
);

-- 2. Bảo đảm ADMIN có quyền nhập quân nhân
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

-- 3. Tạo vai trò chuyên trách nhập quân nhân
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
    'SOLDIER_IMPORTER',
    'Nhân viên nhập quân nhân',
    'Được phân công nhập danh sách quân nhân từ file Excel',
    TRUE,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
WHERE NOT EXISTS (
    SELECT 1
    FROM roles
    WHERE code = 'SOLDIER_IMPORTER'
);

-- 4. Tạo vai trò chuyên trách cập nhật quân nhân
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
    'SOLDIER_EDITOR',
    'Nhân viên cập nhật quân nhân',
    'Được phân công cập nhật hồ sơ quân nhân',
    TRUE,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
WHERE NOT EXISTS (
    SELECT 1
    FROM roles
    WHERE code = 'SOLDIER_EDITOR'
);

-- 5. Gán quyền cho vai trò SOLDIER_IMPORTER
INSERT INTO role_permissions (
    role_id,
    permission_id
)
SELECT
    r.id,
    p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.code = 'SOLDIER_IMPORTER'
  AND p.code IN (
      'SOLDIER_VIEW',
      'SOLDIER_IMPORT'
  )
  AND NOT EXISTS (
      SELECT 1
      FROM role_permissions rp
      WHERE rp.role_id = r.id
        AND rp.permission_id = p.id
  );

-- 6. Gán quyền cho vai trò SOLDIER_EDITOR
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
      'SOLDIER_UPDATE'
  )
  AND NOT EXISTS (
      SELECT 1
      FROM role_permissions rp
      WHERE rp.role_id = r.id
        AND rp.permission_id = p.id
  );
