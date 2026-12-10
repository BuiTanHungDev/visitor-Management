
-- =====================================================
-- V31: AUTHENTICATION SESSIONS
-- Quản lý phiên đăng nhập và thời gian không hoạt động
-- =====================================================

CREATE TABLE auth_sessions (
    id UUID PRIMARY KEY,

    user_id UUID NOT NULL,

    refresh_token_hash VARCHAR(64) NOT NULL UNIQUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    last_activity_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    expires_at TIMESTAMPTZ NOT NULL,

    revoked_at TIMESTAMPTZ,

    CONSTRAINT fk_auth_sessions_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
);

CREATE INDEX idx_auth_sessions_user_id
    ON auth_sessions(user_id);

CREATE INDEX idx_auth_sessions_expires_at
    ON auth_sessions(expires_at);

CREATE INDEX idx_auth_sessions_active
    ON auth_sessions(user_id, last_activity_at)
    WHERE revoked_at IS NULL;

-- =====================================================
-- END V31
-- =====================================================
