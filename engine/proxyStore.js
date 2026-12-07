/**
 * ShotLab — persisted shot -> proxy links (H.264 slow-motion proxies written by SimWatch).
 *
 * Backward compatible by construction: a separate `shot_proxies` table keyed by shot ts in the same
 * SQLite file as SwingDatabase (created if missing; the `shots` table is untouched), or a small JSON
 * file when node:sqlite is unavailable (mirrors SwingDatabase's json-fallback backend).
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { safeVideoBasename } = require('../replay');

const SCHEMA_SQL = `
  CREATE TABLE IF NOT EXISTS shot_proxies (
    ts TEXT PRIMARY KEY,
    proxy_dtl TEXT,
    proxy_fo TEXT,
    slowmo REAL,
    updated_at TEXT
  );
`;

class ProxyStore {
  /**
   * @param {{ db?: object|null, jsonPath?: string|null }} opts  db = SwingDatabase#db (DatabaseSync) when sqlite
   */
  constructor({ db = null, jsonPath = null } = {}) {
    this.db = db && typeof db.exec === 'function' && typeof db.prepare === 'function' ? db : null;
    this.jsonPath = this.db ? null : jsonPath;
    this.rows = new Map();
    if (this.db) {
      this.db.exec(SCHEMA_SQL);
    } else if (this.jsonPath) {
      try {
        const doc = JSON.parse(fs.readFileSync(this.jsonPath, 'utf8'));
        for (const [ts, r] of Object.entries(doc && typeof doc === 'object' ? doc : {})) {
          if (r && typeof r === 'object') this.rows.set(ts, r);
        }
      } catch {
        // missing / unreadable file -> start empty
      }
    }
  }

  /** Record one angle's proxy for a shot ts. */
  set(ts, angle, proxyName, slowmo = null) {
    const name = safeVideoBasename(proxyName);
    if (!ts || typeof ts !== 'string' || !name || (angle !== 'DTL' && angle !== 'FO')) return false;
    const sm = typeof slowmo === 'number' && Number.isFinite(slowmo) ? slowmo : null;
    const now = new Date().toISOString();
    const dtl = angle === 'DTL' ? name : null;
    const fo = angle === 'FO' ? name : null;
    if (this.db) {
      this.db.prepare(`
        INSERT INTO shot_proxies (ts, proxy_dtl, proxy_fo, slowmo, updated_at) VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(ts) DO UPDATE SET
          proxy_dtl = COALESCE(excluded.proxy_dtl, shot_proxies.proxy_dtl),
          proxy_fo = COALESCE(excluded.proxy_fo, shot_proxies.proxy_fo),
          slowmo = COALESCE(excluded.slowmo, shot_proxies.slowmo),
          updated_at = excluded.updated_at
      `).run(ts, dtl, fo, sm, now);
      return true;
    }
    const prev = this.rows.get(ts) || {};
    this.rows.set(ts, {
      proxy_dtl: dtl || prev.proxy_dtl || null,
      proxy_fo: fo || prev.proxy_fo || null,
      slowmo: sm ?? prev.slowmo ?? null,
      updated_at: now,
    });
    this._save();
    return true;
  }

  /** { dtl, fo, slowmo } for a shot ts, or null. */
  get(ts) {
    if (!ts || typeof ts !== 'string') return null;
    let r = null;
    if (this.db) {
      r = this.db.prepare('SELECT proxy_dtl, proxy_fo, slowmo FROM shot_proxies WHERE ts = ?').get(ts) || null;
    } else {
      r = this.rows.get(ts) || null;
    }
    if (!r) return null;
    return { dtl: r.proxy_dtl || null, fo: r.proxy_fo || null, slowmo: r.slowmo ?? null };
  }

  _save() {
    if (!this.jsonPath) return;
    try {
      fs.mkdirSync(path.dirname(this.jsonPath), { recursive: true });
      const tmp = `${this.jsonPath}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(Object.fromEntries(this.rows), null, 2), 'utf8');
      fs.renameSync(tmp, this.jsonPath);
    } catch (err) {
      console.warn('[ShotLab] Could not save proxy links:', err.message);
    }
  }
}

module.exports = { ProxyStore };
