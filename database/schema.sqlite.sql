-- CloudWise SQLite Schema (Used automatically for local zero-config development)

CREATE TABLE IF NOT EXISTS scenarios (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT DEFAULT '',
    template_used TEXT DEFAULT 'custom',
    users_count INTEGER NOT NULL,
    storage_gb REAL NOT NULL,
    data_out_gb REAL NOT NULL,
    os_control INTEGER NOT NULL DEFAULT 0,
    data_on_campus INTEGER NOT NULL DEFAULT 0,
    community_shared INTEGER NOT NULL DEFAULT 0,
    vm_size TEXT NOT NULL DEFAULT 'medium',
    traffic_curve_json TEXT NOT NULL,
    recommended_service TEXT NOT NULL,
    recommended_deployment TEXT NOT NULL,
    lowest_monthly_cost REAL NOT NULL,
    estimate_snapshot_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_scenarios_created_at ON scenarios (created_at DESC);
