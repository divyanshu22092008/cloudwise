/**
 * CloudWise — Database Repository Abstraction
 *
 * - Production: Set DATABASE_URL to use PostgreSQL (Neon / Supabase free tier).
 * - Local dev:  Leave DATABASE_URL empty to use zero-config SQLite via sql.js
 *               (pure JS/WebAssembly, persisted to database/cloudwise.local.sqlite).
 * - Tests:      Set USE_MEMORY_DB=true for isolated in-memory storage.
 */

const fs = require('fs');
const path = require('path');
const { estimateWorkload } = require('../engine/calculator');
const { SEED_SCENARIOS } = require('./seedData');

const SQLITE_SCHEMA = `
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
`;

const POSTGRES_SCHEMA = `
CREATE TABLE IF NOT EXISTS scenarios (
  id VARCHAR(16) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  description TEXT DEFAULT '',
  template_used VARCHAR(60) DEFAULT 'custom',
  users_count INTEGER NOT NULL,
  storage_gb DOUBLE PRECISION NOT NULL,
  data_out_gb DOUBLE PRECISION NOT NULL,
  os_control BOOLEAN NOT NULL DEFAULT FALSE,
  data_on_campus BOOLEAN NOT NULL DEFAULT FALSE,
  community_shared BOOLEAN NOT NULL DEFAULT FALSE,
  vm_size VARCHAR(16) NOT NULL DEFAULT 'medium',
  traffic_curve_json JSONB NOT NULL,
  recommended_service VARCHAR(16) NOT NULL,
  recommended_deployment VARCHAR(24) NOT NULL,
  lowest_monthly_cost DOUBLE PRECISION NOT NULL,
  estimate_snapshot_json JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_scenarios_created_at ON scenarios (created_at DESC);
`;

function mapRow(row) {
  if (!row) return null;
  const trafficCurve =
    typeof row.traffic_curve_json === 'string'
      ? JSON.parse(row.traffic_curve_json)
      : row.traffic_curve_json;
  const estimate =
    typeof row.estimate_snapshot_json === 'string'
      ? JSON.parse(row.estimate_snapshot_json)
      : row.estimate_snapshot_json;

  return {
    id: row.id,
    name: row.name,
    description: row.description || '',
    templateUsed: row.template_used || 'custom',
    workload: {
      name: row.name,
      description: row.description || '',
      templateUsed: row.template_used || 'custom',
      users: Number(row.users_count),
      storageGb: Number(row.storage_gb),
      dataOutGb: Number(row.data_out_gb),
      osControl: Boolean(Number(row.os_control)),
      dataOnCampus: Boolean(Number(row.data_on_campus)),
      communityShared: Boolean(Number(row.community_shared)),
      vmSize: row.vm_size,
      trafficCurve,
    },
    recommendedService: row.recommended_service,
    recommendedDeployment: row.recommended_deployment,
    lowestMonthlyCost: Number(row.lowest_monthly_cost),
    estimate,
    shareUrl: `/scenario/${row.id}`,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : row.updated_at,
  };
}

class PostgresAdapter {
  constructor(connectionString) {
    const { Pool } = require('pg');
    this.mode = 'postgresql';
    this.pool = new Pool({
      connectionString,
      ssl: process.env.DATABASE_SSL === 'false' ? false : { rejectUnauthorized: false },
      max: 10,
    });
  }

  async init() {
    await this.pool.query(POSTGRES_SCHEMA);
    const { rows } = await this.pool.query('SELECT COUNT(*)::int AS count FROM scenarios');
    if (rows[0].count === 0) {
      for (const seed of SEED_SCENARIOS) {
        const estimate = estimateWorkload(seed);
        await this.create(seed.id, seed, estimate);
      }
    }
  }

  async list() {
    const { rows } = await this.pool.query(
      'SELECT * FROM scenarios ORDER BY created_at DESC LIMIT 200'
    );
    return rows.map(mapRow);
  }

  async getById(id) {
    const { rows } = await this.pool.query('SELECT * FROM scenarios WHERE id = $1', [id]);
    return rows.length ? mapRow(rows[0]) : null;
  }

  async create(id, workload, estimate) {
    const now = new Date().toISOString();
    const sql = `
      INSERT INTO scenarios (
        id, name, description, template_used, users_count, storage_gb, data_out_gb,
        os_control, data_on_campus, community_shared, vm_size, traffic_curve_json,
        recommended_service, recommended_deployment, lowest_monthly_cost,
        estimate_snapshot_json, created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7,
        $8, $9, $10, $11, $12::jsonb,
        $13, $14, $15,
        $16::jsonb, $17, $18
      ) RETURNING *
    `;
    const params = [
      id,
      workload.name,
      workload.description || '',
      workload.templateUsed || 'custom',
      workload.users,
      workload.storageGb,
      workload.dataOutGb,
      Boolean(workload.osControl),
      Boolean(workload.dataOnCampus),
      Boolean(workload.communityShared),
      workload.vmSize,
      JSON.stringify(workload.trafficCurve),
      estimate.recommendation.serviceModel,
      estimate.recommendation.deploymentModel,
      estimate.lowestCostOption.totalMonthlyCost,
      JSON.stringify(estimate),
      now,
      now,
    ];
    const { rows } = await this.pool.query(sql, params);
    return mapRow(rows[0]);
  }

  async delete(id) {
    const result = await this.pool.query('DELETE FROM scenarios WHERE id = $1', [id]);
    return result.rowCount > 0;
  }

  async close() {
    await this.pool.end();
  }
}

class SqliteAdapter {
  constructor(dbFilePath, useMemory = false) {
    this.mode = useMemory ? 'sqlite-memory' : 'sqlite-local';
    this.dbFilePath = dbFilePath;
    this.useMemory = useMemory;
    this.db = null;
  }

  async init() {
    const initSqlJs = require('sql.js');

const wasmPath = require.resolve('sql.js/dist/sql-wasm.wasm');

const SQL = await initSqlJs({
  locateFile: () => wasmPath
});

    if (!this.useMemory && fs.existsSync(this.dbFilePath)) {
      const buffer = fs.readFileSync(this.dbFilePath);
      this.db = new SQL.Database(buffer);
    } else {
      this.db = new SQL.Database();
    }

    this.db.run(SQLITE_SCHEMA);

    const countResult = this.db.exec('SELECT COUNT(*) AS count FROM scenarios');
    const count = countResult.length ? countResult[0].values[0][0] : 0;
    if (count === 0) {
      for (const seed of SEED_SCENARIOS) {
        const estimate = estimateWorkload(seed);
        await this.create(seed.id, seed, estimate);
      }
    } else {
      this.persist();
    }
  }

  persist() {
    if (this.useMemory) return;
    const dir = path.dirname(this.dbFilePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const data = this.db.export();
    fs.writeFileSync(this.dbFilePath, Buffer.from(data));
  }

  async list() {
    const stmt = this.db.prepare('SELECT * FROM scenarios ORDER BY created_at DESC LIMIT 200');
    const rows = [];
    while (stmt.step()) {
      rows.push(mapRow(stmt.getAsObject()));
    }
    stmt.free();
    return rows;
  }

  async getById(id) {
    const stmt = this.db.prepare('SELECT * FROM scenarios WHERE id = ?');
    stmt.bind([id]);
    const row = stmt.step() ? mapRow(stmt.getAsObject()) : null;
    stmt.free();
    return row;
  }

  async create(id, workload, estimate) {
    const now = new Date().toISOString();
    const stmt = this.db.prepare(`
      INSERT INTO scenarios (
        id, name, description, template_used, users_count, storage_gb, data_out_gb,
        os_control, data_on_campus, community_shared, vm_size, traffic_curve_json,
        recommended_service, recommended_deployment, lowest_monthly_cost,
        estimate_snapshot_json, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run([
      id,
      workload.name,
      workload.description || '',
      workload.templateUsed || 'custom',
      workload.users,
      workload.storageGb,
      workload.dataOutGb,
      workload.osControl ? 1 : 0,
      workload.dataOnCampus ? 1 : 0,
      workload.communityShared ? 1 : 0,
      workload.vmSize,
      JSON.stringify(workload.trafficCurve),
      estimate.recommendation.serviceModel,
      estimate.recommendation.deploymentModel,
      estimate.lowestCostOption.totalMonthlyCost,
      JSON.stringify(estimate),
      now,
      now,
    ]);
    stmt.free();
    this.persist();
    return this.getById(id);
  }

  async delete(id) {
    const existing = await this.getById(id);
    if (!existing) return false;
    const stmt = this.db.prepare('DELETE FROM scenarios WHERE id = ?');
    stmt.run([id]);
    stmt.free();
    this.persist();
    return true;
  }

  async close() {
    if (this.db) {
      this.persist();
      this.db.close();
      this.db = null;
    }
  }
}

async function createDatabase() {
  const databaseUrl = process.env.DATABASE_URL && process.env.DATABASE_URL.trim();
  const isVercelRuntime = process.env.VERCEL === '1';
  const useMemory = process.env.USE_MEMORY_DB === 'true' || (isVercelRuntime && !databaseUrl);

  if (databaseUrl && !useMemory) {
    const pg = new PostgresAdapter(databaseUrl);
    await pg.init();
    return pg;
  }

  if (isVercelRuntime && !databaseUrl) {
    console.warn(
      '[CloudWise] DATABASE_URL is not configured on Vercel. Using ephemeral in-memory storage; saved scenarios will not persist between function instances.'
    );
  }

  const defaultSqlitePath = path.resolve(__dirname, '../../../database/cloudwise.local.sqlite');
  const sqlitePath = process.env.SQLITE_DB_PATH || defaultSqlitePath;
  const sqlite = new SqliteAdapter(sqlitePath, useMemory);
  await sqlite.init();
  return sqlite;
}

module.exports = { createDatabase };
