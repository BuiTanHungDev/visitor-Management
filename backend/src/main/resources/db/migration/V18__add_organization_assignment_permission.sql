
-- V18: Add permission for managing user-organization assignments

-- 1. Create permission if it does not already exist
INSERT INTO permissions (
    id,
    code,
    name,
    module,
    description,
    created_at
)
SELECT
    gen_random_uuid(),
    'ORGANIZATION_ASSIGNMENT_MANAGE',
    'Quản lý phân công cán bộ đơn vị',
    'ORGANIZATION',
    'Phân công, xem và ngừng phân công cán bộ phụ trách đơn vị',
    CURRENT_TIMESTAMP
WHERE NOT EXISTS (
    SELECT 1
    FROM permissions
    WHERE code = 'ORGANIZATION_ASSIGNMENT_MANAGE'
);

-- 2. Assign permission to ADMIN only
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
  AND p.code = 'ORGANIZATION_ASSIGNMENT_MANAGE'
  AND NOT EXISTS (
      SELECT 1
      FROM role_permissions rp
      WHERE rp.role_id = r.id
        AND rp.permission_id = p.id
  );
