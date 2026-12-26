-- CloudWise PostgreSQL Schema (Compatible with Neon Free and Supabase Free)
-- Run this once when provisioning a new PostgreSQL database.

CREATE TABLE IF NOT EXISTS scenarios (
    id VARCHAR(16) PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    description TEXT DEFAULT '',
    template_used VARCHAR(60) DEFAULT 'custom',
    users_count INTEGER NOT NULL CHECK (users_count >= 1 AND users_count <= 1000000),
    storage_gb DOUBLE PRECISION NOT NULL CHECK (storage_gb >= 0),
    data_out_gb DOUBLE PRECISION NOT NULL CHECK (data_out_gb >= 0),
    os_control BOOLEAN NOT NULL DEFAULT FALSE,
    data_on_campus BOOLEAN NOT NULL DEFAULT FALSE,
    community_shared BOOLEAN NOT NULL DEFAULT FALSE,
    vm_size VARCHAR(16) NOT NULL DEFAULT 'medium' CHECK (vm_size IN ('small', 'medium', 'large')),
    traffic_curve_json JSONB NOT NULL,
    recommended_service VARCHAR(16) NOT NULL,
    recommended_deployment VARCHAR(24) NOT NULL,
    lowest_monthly_cost DOUBLE PRECISION NOT NULL,
    estimate_snapshot_json JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_scenarios_created_at ON scenarios (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_scenarios_service_model ON scenarios (recommended_service);
