
-- =============================================
-- V32: Add Gate Exit Confirmation Permission
-- =============================================

-- 1. Bổ sung quyền Checkout tại cổng chính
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
    'Xác nhận Checkout tại cổng',
    'GATE',
    'Xác nhận cho toàn bộ thân nhân kết thúc lượt thăm tại cổng chính'
WHERE NOT EXISTS (
    SELECT 1
    FROM permissions
    WHERE code = 'GATE_EXIT_CONFIRM'
);

-- 2. Gán quyền Checkout cho ADMIN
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
  AND p.code = 'GATE_EXIT_CONFIRM'
  AND NOT EXISTS (
      SELECT 1
      FROM role_permissions rp
      WHERE rp.role_id = r.id
        AND rp.permission_id = p.id
  );

-- 3. Gán quyền quét QR và Checkout cho GATE_OFFICER
INSERT INTO role_permissions (
    role_id,
    permission_id
)
SELECT
    r.id,
    p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.code = 'GATE_OFFICER'
  AND p.code IN (
      'GATE_VERIFY',
      'GATE_EXIT_CONFIRM'
  )
  AND NOT EXISTS (
      SELECT 1
      FROM role_permissions rp
      WHERE rp.role_id = r.id
        AND rp.permission_id = p.id
  );
