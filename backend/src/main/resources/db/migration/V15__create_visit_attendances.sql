
-- =========================================================
-- V15: Create visit attendances
-- Quản lý quá trình vào/ra của từng thân nhân tại đơn vị.
-- =========================================================

CREATE TABLE visit_attendances (
    id UUID PRIMARY KEY,

    registration_id UUID NOT NULL,
    participant_id UUID NOT NULL,

    status VARCHAR(30) NOT NULL DEFAULT 'CHECKED_IN',

    -- Xác nhận vào cổng
    checked_in_at TIMESTAMP WITH TIME ZONE NOT NULL,
    checked_in_by UUID NOT NULL,

    -- Đơn vị xác nhận thân nhân đã rời khỏi đơn vị
    unit_exit_confirmed_at TIMESTAMP WITH TIME ZONE,
    unit_exit_confirmed_by UUID,

    -- Cổng chính xác nhận thân nhân đã ra khỏi cổng
    gate_exit_confirmed_at TIMESTAMP WITH TIME ZONE,
    gate_exit_confirmed_by UUID,

    notes VARCHAR(500),

    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_visit_attendances_registration
        FOREIGN KEY (registration_id)
        REFERENCES visit_registrations(id),

    CONSTRAINT fk_visit_attendances_participant
        FOREIGN KEY (participant_id)
        REFERENCES registration_participants(id),

    CONSTRAINT fk_visit_attendances_checked_in_by
        FOREIGN KEY (checked_in_by)
        REFERENCES users(id),

    CONSTRAINT fk_visit_attendances_unit_exit_by
        FOREIGN KEY (unit_exit_confirmed_by)
        REFERENCES users(id),

    CONSTRAINT fk_visit_attendances_gate_exit_by
        FOREIGN KEY (gate_exit_confirmed_by)
        REFERENCES users(id),

    -- Một người chỉ có một bản ghi tiếp nhận
    CONSTRAINT uk_visit_attendances_participant
        UNIQUE (participant_id),

    -- Chỉ chấp nhận các trạng thái nghiệp vụ hợp lệ
    CONSTRAINT chk_visit_attendances_status
        CHECK (
            status IN (
                'CHECKED_IN',
                'UNIT_EXIT_CONFIRMED',
                'COMPLETED'
            )
        ),

    -- Đã xác nhận đơn vị thì phải có thời gian và người xác nhận
    CONSTRAINT chk_visit_attendances_unit_exit
        CHECK (
            (
                unit_exit_confirmed_at IS NULL
                AND unit_exit_confirmed_by IS NULL
            )
            OR
            (
                unit_exit_confirmed_at IS NOT NULL
                AND unit_exit_confirmed_by IS NOT NULL
            )
        ),

    -- Đã xác nhận cổng thì phải có thời gian và người xác nhận
    CONSTRAINT chk_visit_attendances_gate_exit
        CHECK (
            (
                gate_exit_confirmed_at IS NULL
                AND gate_exit_confirmed_by IS NULL
            )
            OR
            (
                gate_exit_confirmed_at IS NOT NULL
                AND gate_exit_confirmed_by IS NOT NULL
            )
        ),

    -- Chỉ được hoàn tất sau khi đơn vị và cổng cùng xác nhận
    CONSTRAINT chk_visit_attendances_completed
        CHECK (
            status <> 'COMPLETED'
            OR (
                unit_exit_confirmed_at IS NOT NULL
                AND gate_exit_confirmed_at IS NOT NULL
            )
        )
);

-- Tối ưu tra cứu danh sách người tham gia theo đăng ký
CREATE INDEX idx_visit_attendances_registration
    ON visit_attendances(registration_id);

-- Tối ưu tra cứu theo trạng thái
CREATE INDEX idx_visit_attendances_status
    ON visit_attendances(status);

-- Tối ưu thống kê theo thời gian vào cổng
CREATE INDEX idx_visit_attendances_checked_in_at
    ON visit_attendances(checked_in_at);
