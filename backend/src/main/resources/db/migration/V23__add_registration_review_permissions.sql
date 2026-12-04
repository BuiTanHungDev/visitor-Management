
-- =====================================================
-- V23: Bổ sung quyền tiếp nhận và xác minh hồ sơ đăng ký
-- =====================================================

-- 1. Tạo quyền mới
INSERT INTO permissions (
    id,
    code,
    name,
    module,
    description
)
SELECT
    gen_random_uuid(),
    p.code,
    p.name,
    p.module,
    p.description
FROM (
    VALUES
        (
            'REGISTRATION_REVIEW',
            'Tiếp nhận hồ sơ đăng ký',
            'REGISTRATION',
            'Xem danh sách, tiếp nhận và trả hồ sơ đăng ký thăm'
        ),
        (
            'REGISTRATION_VERIFY',
            'Xác minh hồ sơ đăng ký',
            'REGISTRATION',
            'Xác minh hồ sơ đăng ký sau khi tiếp nhận'
        )
) AS p(code, name, module, description)
WHERE NOT EXISTS (
    SELECT 1
    FROM permissions existing
    WHERE existing.code = p.code
);

-- 2. Gán quyền cho REGISTRATION_OFFICER
INSERT INTO role_permissions (
    role_id,
    permission_id
)
SELECT
    r.id,
    p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.code = 'REGISTRATION_OFFICER'
AND p.code IN (
    'REGISTRATION_REVIEW',
    'REGISTRATION_VERIFY'
)
AND NOT EXISTS (
    SELECT 1
    FROM role_permissions rp
    WHERE rp.role_id = r.id
      AND rp.permission_id = p.id
);

-- 3. Gán quyền cho ADMIN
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
AND p.code IN (
    'REGISTRATION_REVIEW',
    'REGISTRATION_VERIFY'
)
AND NOT EXISTS (
    SELECT 1
    FROM role_permissions rp
    WHERE rp.role_id = r.id
      AND rp.permission_id = p.id
);
