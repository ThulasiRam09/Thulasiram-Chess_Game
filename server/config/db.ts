import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { Pool } from 'pg';
import { env } from './env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface DbRow {
  [key: string]: unknown;
}

class DatabaseAdapter {
  private pgPool: Pool | null = null;
  private sqliteDb: DatabaseSync | null = null;
  private mode: 'postgres' | 'sqlite' = 'sqlite';

  async init(): Promise<void> {
    const directSchemaPath = path.join(__dirname, 'schema.sql');
    const fallbackSchemaPath = path.resolve(__dirname, '../../server/config/schema.sql');
    const schemaPath = fs.existsSync(directSchemaPath) ? directSchemaPath : fallbackSchemaPath;
    const schemaSql = fs.readFileSync(schemaPath, 'utf-8');

    if (env.databaseUrl) {
      this.mode = 'postgres';
      this.pgPool = new Pool({
        connectionString: env.databaseUrl,
        ssl: env.databaseUrl.includes('localhost') || env.databaseUrl.includes('127.0.0.1')
          ? false
          : { rejectUnauthorized: false },
      });
      await this.pgPool.query(schemaSql);
      await this.pgPool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS full_name TEXT NOT NULL DEFAULT ''`).catch(() => undefined);
      await this.pgPool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS auth_provider TEXT NOT NULL DEFAULT 'local'`).catch(() => undefined);
      console.log('[DB] Connected to PostgreSQL / Supabase');
    } else {
      this.mode = 'sqlite';
      const dataDir = path.resolve(__dirname, '../data');
      fs.mkdirSync(dataDir, { recursive: true });
      const dbPath = path.join(dataDir, 'chess_arena.db');
      this.sqliteDb = new DatabaseSync(dbPath);
      this.sqliteDb.exec('PRAGMA journal_mode = WAL;');
      this.sqliteDb.exec('PRAGMA foreign_keys = ON;');
      this.sqliteDb.exec(schemaSql);
      try {
        this.sqliteDb.exec(`ALTER TABLE users ADD COLUMN full_name TEXT NOT NULL DEFAULT ''`);
      } catch {
        // Column already exists
      }
      try {
        this.sqliteDb.exec(`ALTER TABLE users ADD COLUMN auth_provider TEXT NOT NULL DEFAULT 'local'`);
      } catch {
        // Column already exists
      }
      console.log(`[DB] Initialized local SQLite database at ${dbPath}`);
    }
  }

  getMode(): 'postgres' | 'sqlite' {
    return this.mode;
  }

  private adaptForSqlite(sql: string, params: unknown[]): { sql: string; values: unknown[] } {
    const values: unknown[] = [];
    const adaptedSql = sql.replace(/\$(\d+)/g, (_, idxStr: string) => {
      const idx = Number(idxStr) - 1;
      const val = params[idx];
      values.push(val === undefined ? null : val);
      return '?';
    });
    return { sql: adaptedSql, values };
  }

  async query<T extends DbRow = DbRow>(sql: string, params: unknown[] = []): Promise<T[]> {
    if (this.mode === 'postgres' && this.pgPool) {
      const res = await this.pgPool.query<T>(sql, params);
      return res.rows;
    }

    if (!this.sqliteDb) {
      throw new Error('Database not initialized');
    }

    const { sql: sqliteSql, values } = this.adaptForSqlite(sql, params);
    const trimmed = sqliteSql.trim().toUpperCase();
    const stmt = this.sqliteDb.prepare(sqliteSql);

    if (trimmed.startsWith('SELECT') || trimmed.includes('RETURNING')) {
      return stmt.all(...(values as never[])) as T[];
    }
    stmt.run(...(values as never[]));
    return [];
  }

  async queryOne<T extends DbRow = DbRow>(sql: string, params: unknown[] = []): Promise<T | null> {
    const rows = await this.query<T>(sql, params);
    return rows[0] ?? null;
  }

  async execute(sql: string, params: unknown[] = []): Promise<void> {
    if (this.mode === 'postgres' && this.pgPool) {
      await this.pgPool.query(sql, params);
      return;
    }

    if (!this.sqliteDb) {
      throw new Error('Database not initialized');
    }

    const { sql: sqliteSql, values } = this.adaptForSqlite(sql, params);
    const stmt = this.sqliteDb.prepare(sqliteSql);
    stmt.run(...(values as never[]));
  }
}

export const db = new DatabaseAdapter();
