
-- =============================================
-- V29: Create Soldier Profile Details
-- =============================================

-- 1. Thông tin cá nhân mở rộng của quân nhân
CREATE TABLE soldier_personal_details (
    id UUID PRIMARY KEY,
    soldier_id UUID NOT NULL UNIQUE,

    date_of_birth DATE,
    military_specialty VARCHAR(150),
    education_level VARCHAR(100),
    ethnicity VARCHAR(100),
    religion VARCHAR(100),
    political_status VARCHAR(100),
    health_status VARCHAR(100),

    hometown TEXT,
    residence TEXT,
    notes TEXT,

    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_soldier_personal_details_soldier
        FOREIGN KEY (soldier_id)
        REFERENCES soldiers(id)
        ON DELETE CASCADE
);

CREATE INDEX idx_soldier_personal_details_soldier
    ON soldier_personal_details(soldier_id);


-- 2. Thành viên gia đình quân nhân
CREATE TABLE soldier_family_members (
    id UUID PRIMARY KEY,
    soldier_id UUID NOT NULL,

    relationship_type VARCHAR(30) NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    birth_date DATE,
    birth_year INTEGER,
    notes TEXT,

    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_soldier_family_members_soldier
        FOREIGN KEY (soldier_id)
        REFERENCES soldiers(id)
        ON DELETE CASCADE,

    CONSTRAINT chk_soldier_family_members_birth_year
        CHECK (birth_year IS NULL OR birth_year BETWEEN 1800 AND 2200)
);

CREATE INDEX idx_soldier_family_members_soldier
    ON soldier_family_members(soldier_id);

CREATE INDEX idx_soldier_family_members_relationship
    ON soldier_family_members(relationship_type);


-- 3. Thông tin liên hệ gia đình
CREATE TABLE soldier_contacts (
    id UUID PRIMARY KEY,
    soldier_id UUID NOT NULL,

    contact_type VARCHAR(30),
    contact_name VARCHAR(150),
    phone_number VARCHAR(30) NOT NULL,
    notes TEXT,

    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_soldier_contacts_soldier
        FOREIGN KEY (soldier_id)
        REFERENCES soldiers(id)
        ON DELETE CASCADE
);

CREATE INDEX idx_soldier_contacts_soldier
    ON soldier_contacts(soldier_id);

CREATE INDEX idx_soldier_contacts_phone
    ON soldier_contacts(phone_number);
