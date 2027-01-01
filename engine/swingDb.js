/**
 * ShotLab — Local SQLite Swing Pattern Database (zero native C++ build dependencies).
 *
 * Uses Node.js 22+ built-in `node:sqlite` (`DatabaseSync`, also bundled in Electron 35+)
 * to store every real swing in `shotlab/data/swings.sqlite`, automatically sync historical
 * SimWatch `Swings/Sessions/YYYY-MM-DD/shots.jsonl` files, and run fast pattern queries:
 *   - 2D DECADE dispersion & root-cause stroke-leak breakdown per club
 *   - A/B Active Feel comparison verdicts
 *   - Multi-session daily skill trends & warmup/fatigue curve
 *   - 14-club Bag Gapping & Stopping-Power report
 *   - "Compare vs Best" benchmark shot lookup (preferring shots with Kinovea video clips)
 *
 * Falls back cleanly to a JSON-backed in-memory store if `node:sqlite` is unavailable.
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { CLUB_ORDER, CLUB_CATEGORY_GROUPS, CLUB_SPECS } = require('./constants');
const { computeDispersionStats, NON_FAULT_DELIVERY_IDS } = require('./strokesGained');
const { isKidsZoneRawShot } = require('./kids');
const { isShortType } = require('./shotType');
const { BASELINE_WINDOW } = require('./shortGrade');

let DatabaseSync = null;
try {
  ({ DatabaseSync } = require('node:sqlite'));
} catch {
  DatabaseSync = null;
}

const SCHEMA_SQL = `
  CREATE TABLE IF NOT EXISTS shots (
    id TEXT PRIMARY KEY,
    ts TEXT NOT NULL,
    session_date TEXT NOT NULL,
    club TEXT NOT NULL,
    predicted_club TEXT,
    confirmed_club TEXT,
    confidence REAL,
    practice_mode TEXT DEFAULT 'real',
    feel_id TEXT,
    drill_id TEXT,
    source TEXT DEFAULT 'live',
    ball_speed REAL,
    club_speed REAL,
    smash REAL,
    vla REAL,
    hla REAL,
    total_spin REAL,
    back_spin REAL,
    spin_axis REAL,
    aoa REAL,
    path REAL,
    face_to_target REAL,
    face_to_path REAL,
    est_dyn_loft REAL,
    est_shaft_lean REAL,
    carry_yds REAL,
    total_yds REAL,
    apex_ft REAL,
    descent_deg REAL,
    curve_yds REAL,
    offline_yds REAL,
    shot_shape TEXT,
    delivery_id TEXT,
    delivery_name TEXT,
    strike_location TEXT,
    score INTEGER,
    sg_shot REAL,
    left_on_table_yds REAL,
    clip_dtl TEXT,
    clip_fo TEXT,
    is_goto INTEGER DEFAULT 0,
    deleted INTEGER DEFAULT 0,
    tags_json TEXT,
    session_id TEXT,
    club_source TEXT DEFAULT 'guess',
    raw_json TEXT,
    shot_type TEXT,
    shot_type_source TEXT,
    loft_deg REAL,
    target_yds REAL
  );
  CREATE INDEX IF NOT EXISTS idx_shots_ts ON shots(ts DESC);
  CREATE INDEX IF NOT EXISTS idx_shots_club_ts ON shots(club, ts DESC);
  CREATE INDEX IF NOT EXISTS idx_shots_date ON shots(session_date DESC);
  CREATE INDEX IF NOT EXISTS idx_shots_feel ON shots(feel_id);

  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    notes TEXT,
    practice_mode TEXT DEFAULT 'real',
    status TEXT DEFAULT 'open',
    started_at TEXT NOT NULL,
    ended_at TEXT
  );
  CREATE INDEX IF NOT EXISTS idx_sessions_started ON sessions(started_at DESC);
  CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT);
`;

// Putts, chips, pitches and partial wedges stay out of full-swing averages. Unclassified rows count as full.
const NOT_FULL_TYPES = new Set(['putt', 'chip', 'pitch', 'partial']);
const FULL_SQL = "COALESCE(shot_type, 'full') NOT IN ('putt', 'chip', 'pitch', 'partial')";
const SHORT_SQL = "shot_type IN ('chip', 'pitch', 'partial')";
const isFullRow = (r) => !NOT_FULL_TYPES.has(r.shot_type);
const isShortRow = (r) => isShortType(r.shot_type);

const VALID_CONTACT_TAGS = new Set(['crisp_nipper', 'mat_fat', 'thin_skull', 'stock']);

function sanitizeShotTags(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const wedgeCell = (typeof raw.wedgeCell === 'string' && raw.wedgeCell.trim())
    ? raw.wedgeCell.trim().slice(0, 20)
    : null;
  const contactTag = (typeof raw.contactTag === 'string' && VALID_CONTACT_TAGS.has(raw.contactTag.trim()))
    ? raw.contactTag.trim()
    : null;
  const frNum = Number(raw.flowRating);
  const flowRating = (raw.flowRating !== null && raw.flowRating !== undefined && raw.flowRating !== '' && typeof raw.flowRating !== 'boolean' && Number.isFinite(frNum) && frNum >= 1 && frNum <= 5)
    ? Math.round(frNum)
    : null;
  const note = (typeof raw.note === 'string' && raw.note.trim())
    ? raw.note.trim().slice(0, 80)
    : null;
  if (!wedgeCell && !contactTag && !flowRating && !note) return null;
  return { wedgeCell, contactTag, flowRating, note };
}

function parseShotTags(val) {
  if (!val) return null;
  if (typeof val === 'object') return sanitizeShotTags(val);
  try {
    return sanitizeShotTags(JSON.parse(String(val)));
  } catch {
    return null;
  }
}

function serializeShotTags(val) {
  const clean = sanitizeShotTags(val);
  return clean ? JSON.stringify(clean) : null;
}

function isSyntheticRawShot(raw) {
  return Boolean(raw && typeof raw === 'object' && (raw.simulated || raw.demo || raw.source === 'demo'));
}

function isQuarantinedGameLabShot(raw, quarantineSet = null) {
  if (!raw || typeof raw !== 'object') return false;
  if (raw.session_id === 'gamelab_arcade') return true;
  if (quarantineSet instanceof Set && typeof raw.ts === 'string' && quarantineSet.has(raw.ts)) return true;
  return false;
}

function toNumOrNull(v) {
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

function deriveSiblingClips(clipName) {
  if (!clipName || typeof clipName !== 'string') return { dtl: null, fo: null };
  const clean = clipName.trim();
  if (!clean) return { dtl: null, fo: null };
  if (/_DTL(\.[^.]+)$/i.test(clean)) {
    return { dtl: clean, fo: clean.replace(/_DTL(\.[^.]+)$/i, '_FO$1') };
  }
  if (/_FO(\.[^.]+)$/i.test(clean)) {
    return { dtl: clean.replace(/_FO(\.[^.]+)$/i, '_DTL$1'), fo: clean };
  }
  return { dtl: clean, fo: null };
}

function rowFromAnalyzed(analyzed, extra = {}) {
  const m = analyzed.metrics || {};
  const fl = analyzed.flight || {};
  const dp = analyzed.dplane || {};
  const del = analyzed.delivery || {};
  const st = analyzed.strike || {};
  const pot = analyzed.potential || {};
  const sc = analyzed.scorecard || {};
  const det = analyzed.clubDetection || {};
  const sg = analyzed.strokesGained || {};
  const raw = analyzed.raw || {};

  const ts = analyzed.ts || new Date().toISOString();
  const sessionDate = String(ts).slice(0, 10);
  const clipInfo = deriveSiblingClips(extra.clip || raw.clip || analyzed.clipDtl || null);

  return {
    id: analyzed.id,
    ts,
    session_date: sessionDate,
    club: analyzed.activeClub || '7I',
    predicted_club: det.predictedClub || null,
    confirmed_club: analyzed.confirmedClub || null,
    club_source: analyzed.confirmedClub ? 'confirmed' : (analyzed.clubSource === 'inferred' ? 'inferred' : 'guess'),
    confidence: toNumOrNull(det.confidencePct),
    practice_mode: extra.practiceMode || analyzed.practiceMode || 'real',
    feel_id: extra.feelId ?? raw.feel_id ?? analyzed.feelId ?? null,
    drill_id: extra.drillId ?? raw.drill_id ?? analyzed.drillId ?? null,
    source: extra.source || raw.source || 'live',
    ball_speed: toNumOrNull(m.ballSpeed),
    club_speed: toNumOrNull(m.clubSpeed),
    smash: toNumOrNull(m.smash),
    vla: toNumOrNull(m.vla),
    hla: toNumOrNull(m.hla),
    total_spin: toNumOrNull(m.totalSpin),
    back_spin: toNumOrNull(m.backSpin),
    spin_axis: toNumOrNull(m.spinAxis),
    aoa: toNumOrNull(m.aoa),
    path: toNumOrNull(m.path),
    face_to_target: toNumOrNull(dp.faceToTarget),
    face_to_path: toNumOrNull(dp.faceToPath),
    est_dyn_loft: toNumOrNull(del.estDynamicLoft),
    est_shaft_lean: toNumOrNull(del.estShaftLean),
    carry_yds: toNumOrNull(m.effectiveCarry ?? fl.carryYds),
    total_yds: toNumOrNull(m.totalYds ?? fl.totalYds),
    apex_ft: toNumOrNull(fl.apexFt),
    descent_deg: toNumOrNull(fl.descentAngleDeg),
    curve_yds: toNumOrNull(fl.curveYds),
    offline_yds: toNumOrNull(fl.offlineYds),
    shot_shape: analyzed.shotShape ? analyzed.shotShape.name : null,
    delivery_id: del.id || null,
    delivery_name: del.name || null,
    strike_location: st.location || null,
    score: Number.isFinite(sc.score) ? Math.round(sc.score) : null,
    sg_shot: toNumOrNull(sg.sg),
    left_on_table_yds: toNumOrNull(pot.totalLeftOnTableYds),
    clip_dtl: extra.clipDtl ?? clipInfo.dtl,
    clip_fo: extra.clipFo ?? clipInfo.fo,
    is_goto: extra.isGoTo ? 1 : 0,
    deleted: 0,
    tags_json: serializeShotTags(extra.tags !== undefined ? extra.tags : analyzed.tags),
    session_id: extra.sessionId ?? analyzed.sessionId ?? null,
    raw_json: JSON.stringify(raw),
    shot_type: analyzed.shotType || null,
    shot_type_source: analyzed.shotTypeSource || null,
    loft_deg: toNumOrNull(analyzed.loft),
    target_yds: toNumOrNull(analyzed.targetYds),
  };
}

class SwingDatabase {
  constructor(dbPath) {
    this.dbPath = dbPath;
    this.backend = 'memory';
    this.db = null;
    this._fallbackRows = new Map();
    this._fallbackFile = null;
    this._fallbackSessions = new Map();
    this._fallbackSessionsFile = null;
    this._gameLabQuarantineIds = new Set();

    if (dbPath && dbPath !== ':memory:') {
      fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    }

    if (DatabaseSync) {
      this.db = new DatabaseSync(dbPath || ':memory:');
      this.backend = 'sqlite';
      if (dbPath && dbPath !== ':memory:') {
        try {
          this.db.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL;');
        } catch {
          // ignore pragma errors on restricted filesystems
        }
      }
      this.db.exec(SCHEMA_SQL);
      const cols = this.db.prepare('PRAGMA table_info(shots)').all();
      if (!cols.some((c) => c && c.name === 'deleted')) {
        this.db.exec('ALTER TABLE shots ADD COLUMN deleted INTEGER DEFAULT 0;');
      }
      if (!cols.some((c) => c && c.name === 'tags_json')) {
        this.db.exec('ALTER TABLE shots ADD COLUMN tags_json TEXT;');
      }
      if (!cols.some((c) => c && c.name === 'session_id')) {
        this.db.exec('ALTER TABLE shots ADD COLUMN session_id TEXT;');
      }
      // 'confirmed' | 'inferred' | 'guess'. Rows from before this column existed were never sequence-inferred:
      // confirmed_club marks the confirmed ones, everything else was a per-shot guess.
      if (!cols.some((c) => c && c.name === 'club_source')) {
        this.db.exec("ALTER TABLE shots ADD COLUMN club_source TEXT DEFAULT 'guess';");
        if (cols.some((c) => c && c.name === 'confirmed_club')) {
          this.db.exec("UPDATE shots SET club_source = 'confirmed' WHERE confirmed_club IS NOT NULL;");
        }
      }
      this.db.exec('CREATE INDEX IF NOT EXISTS idx_shots_deleted ON shots(deleted);');
      this.db.exec('CREATE INDEX IF NOT EXISTS idx_shots_session ON shots(session_id, ts DESC);');
      for (const [col, type] of [['shot_type', 'TEXT'], ['shot_type_source', 'TEXT'], ['loft_deg', 'REAL'], ['target_yds', 'REAL'], ['roll_mark', 'TEXT']]) {
        if (!cols.some((c) => c && c.name === col)) this.db.exec(`ALTER TABLE shots ADD COLUMN ${col} ${type};`);
      }
      this.db.exec('CREATE INDEX IF NOT EXISTS idx_shots_short ON shots(club, shot_type, ts DESC);');
    } else {
      this.backend = 'json-fallback';
      if (dbPath && dbPath !== ':memory:') {
        this._fallbackFile = dbPath.replace(/\.sqlite$/i, '.json');
        this._fallbackSessionsFile = dbPath.replace(/\.sqlite$/i, '.sessions.json');
        this._loadFallback();
        this._loadFallbackSessions();
      }
    }
  }

  _loadFallback() {
    try {
      if (this._fallbackFile && fs.existsSync(this._fallbackFile)) {
        const arr = JSON.parse(fs.readFileSync(this._fallbackFile, 'utf8'));
        if (Array.isArray(arr)) {
          for (const r of arr) {
            if (r && r.id) this._fallbackRows.set(r.id, r.club_source ? r : { ...r, club_source: r.confirmed_club ? 'confirmed' : 'guess' });
          }
        }
      }
    } catch {
      // ignore corrupted fallback file
    }
  }

  _writeFallback() {
    if (!this._fallbackFile) return;
    const tmp = `${this._fallbackFile}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify([...this._fallbackRows.values()]), 'utf8');
    fs.renameSync(tmp, this._fallbackFile);
  }

  _saveFallback() {
    try {
      this._writeFallback();
    } catch {
      // ignore write errors
    }
  }

  _loadFallbackSessions() {
    try {
      if (this._fallbackSessionsFile && fs.existsSync(this._fallbackSessionsFile)) {
        const arr = JSON.parse(fs.readFileSync(this._fallbackSessionsFile, 'utf8'));
        if (Array.isArray(arr)) {
          for (const s of arr) {
            if (s && s.id) this._fallbackSessions.set(s.id, s);
          }
        }
      }
    } catch {
      // ignore corrupted fallback sessions file
    }
  }

  _saveFallbackSessions() {
    if (!this._fallbackSessionsFile) return;
    try {
      const tmp = `${this._fallbackSessionsFile}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify([...this._fallbackSessions.values()]), 'utf8');
      fs.renameSync(tmp, this._fallbackSessionsFile);
    } catch {
      // ignore write errors
    }
  }

  close() {
    if (this.db) {
      try { this.db.close(); } catch {}
      this.db = null;
    }
  }

  /** A copy of the store as it was before history was first rewritten. Made once; throws if it cannot be. */
  _backupOnce(suffix = 'pre-roll-model') {
    const file = this.db ? this.dbPath : this._fallbackFile;
    if (!file || file === ':memory:' || !fs.existsSync(file)) return null;
    const backup = `${file}.${suffix}.bak`;
    if (fs.existsSync(backup)) return null;
    const tmp = `${backup}.tmp`;
    fs.rmSync(tmp, { force: true });
    try {
      if (this.db) this.db.prepare('VACUUM INTO ?').run(tmp); // includes what is still in the WAL
      else fs.copyFileSync(file, tmp);
      fs.renameSync(tmp, backup);
    } catch (err) {
      try { fs.rmSync(tmp, { force: true }); } catch {} // do not leave a partial copy behind
      throw err;
    }
    return backup;
  }

  /** Record that a row's stored total is the one roll model `key` stands for. */
  _markRoll(id, key) {
    if (this.db) {
      this.db.prepare("UPDATE shots SET roll_mark = ? || '|' || COALESCE(total_yds, '') WHERE id = ?").run(key, id);
    } else {
      const r = this._fallbackRows.get(id);
      if (r) this._fallbackRows.set(id, { ...r, roll_mark: `${key}|${r.total_yds ?? ''}` });
    }
  }

  /**
   * Rewrite total_yds / sg_shot of every row not yet on roll model `key` (see engine/rollHistory.js). roll_mark
   * holds the model and the total it left, so a row added or re-totalled by a build that does not know the column
   * (after going back a version) is picked up again. Rows are computed in chunks that yield to the event loop,
   * then written in one transaction. Never throws: on any failure nothing is rewritten, and the next call tries again.
   */
  retotalShots(job) {
    this._retotalRun = this._retotalShots(job);
    return this._retotalRun;
  }

  async _retotalShots({ key, compute, shouldAbort = () => false, chunkSize = 200 }) {
    const out = { status: 'current', updated: 0, reported: 0, unusable: 0, kids: 0, backup: null };
    const open = () => this.backend !== 'sqlite' || this.db !== null;
    try {
      if (!open()) return out;
      this._rollKey = key; // rows saved from now on are computed on this model
      const rows = this.db
        ? this.db.prepare(`SELECT id, club, practice_mode, drill_id, carry_yds, total_yds, sg_shot, offline_yds, raw_json
            FROM shots WHERE roll_mark IS NOT (? || '|' || COALESCE(total_yds, ''))`).all(key)
        : [...this._fallbackRows.values()].filter((r) => r.roll_mark !== `${key}|${r.total_yds ?? ''}`).map((r) => ({ ...r }));
      if (!rows.length) return out;
      out.backup = this._backupOnce();

      const changes = [];
      const kept = []; // monitor-reported, unusable, kids or already right: marked, not changed
      for (let i = 0; i < rows.length; i += 1) {
        if (i && i % chunkSize === 0) {
          await new Promise((resolve) => setImmediate(resolve));
          if (!open() || shouldAbort()) return { ...out, status: 'aborted' };
        }
        const row = rows[i];
        const r = compute(row);
        if (r.status !== 'update') out[r.status] += 1;
        if (r.status === 'update' && (r.total_yds !== row.total_yds || r.sg_shot !== row.sg_shot)) changes.push({ row, next: r });
        else kept.push(row.id);
      }
      if (!open() || shouldAbort()) return { ...out, status: 'aborted' };

      if (this.db) {
        this.db.exec('BEGIN IMMEDIATE');
        try {
          // a row rewritten while we were computing already has the current model: leave it
          const stmt = this.db.prepare('UPDATE shots SET total_yds = ?, sg_shot = ? WHERE id = ? AND total_yds IS ? AND sg_shot IS ?');
          for (const { row, next } of changes) {
            const done = Number(stmt.run(next.total_yds, next.sg_shot, row.id, row.total_yds, row.sg_shot).changes || 0);
            out.updated += done;
            if (done) this._markRoll(row.id, key);
          }
          for (const id of kept) this._markRoll(id, key);
          this.db.exec('COMMIT');
        } catch (err) {
          try { this.db.exec('ROLLBACK'); } catch {}
          throw err;
        }
      } else {
        const before = new Map(this._fallbackRows);
        try {
          for (const { row, next } of changes) {
            const cur = this._fallbackRows.get(row.id);
            if (!cur || cur.total_yds !== row.total_yds || cur.sg_shot !== row.sg_shot) continue;
            this._fallbackRows.set(row.id, { ...cur, total_yds: next.total_yds, sg_shot: next.sg_shot });
            this._markRoll(row.id, key);
            out.updated += 1;
          }
          for (const id of kept) this._markRoll(id, key);
          this._writeFallback();
        } catch (err) {
          this._fallbackRows = before;
          throw err;
        }
      }
      return { ...out, status: 'done' };
    } catch (err) {
      return { ...out, updated: 0, status: 'failed', error: err.message };
    }
  }

  _shotTypeKey() {
    if (this.db) return this.db.prepare("SELECT value FROM meta WHERE key = 'shot_type_model'").get()?.value ?? null;
    if (!this._fallbackFile) return this._fallbackTypeKey ?? null;
    try { return fs.readFileSync(`${this._fallbackFile}.types`, 'utf8'); } catch { return null; }
  }

  _setShotTypeKey(key) {
    if (this.db) {
      this.db.prepare("INSERT INTO meta (key, value) VALUES ('shot_type_model', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(key);
    } else if (this._fallbackFile) {
      fs.writeFileSync(`${this._fallbackFile}.types`, key, 'utf8');
    } else {
      this._fallbackTypeKey = key;
    }
  }

  /**
   * Classify stored history (see engine/shotTypeHistory.js): every row when the rule version changes, otherwise only
   * rows without a type (added by a build that does not know the column). Rows that cannot be classified are marked
   * 'skip'. Same rules as retotalShots: computed in chunks that yield to the event loop, backed up once, written in
   * one transaction, never throws, user choices are kept.
   */
  async retypeShots({ key, compute, shouldAbort = () => false, chunkSize = 50 }) {
    const out = { status: 'current', updated: 0, user: 0, unusable: 0, kids: 0, backup: null };
    const open = () => this.backend !== 'sqlite' || this.db !== null;
    try {
      // let a totals pass finish first: both write sg_shot, and it must not lose a row to us
      let totals = null;
      for (let seen = null; this._retotalRun && seen !== this._retotalRun;) {
        seen = this._retotalRun;
        totals = await seen;
      }
      // if totals could not be backed up or written, leave the whole history as it was
      if (totals?.status === 'failed') return { ...out, status: 'failed', error: totals.error };
      if (!open()) return out;
      const all = this._shotTypeKey() !== key;
      let rows;
      if (this.db) {
        rows = this.db.prepare(`SELECT * FROM shots ${all ? '' : "WHERE shot_type IS NULL AND shot_type_source IS NOT 'skip'"} ORDER BY ts`).all();
      } else {
        rows = [...this._fallbackRows.values()]
          .filter((r) => all || ((r.shot_type ?? null) === null && r.shot_type_source !== 'skip'))
          .map((r) => ({ ...r }));
      }
      if (!all && !rows.length) return out;
      if (rows.length) out.backup = this._backupOnce('pre-shot-types');

      const changes = [];
      for (let i = 0; i < rows.length; i += 1) {
        if (i && i % chunkSize === 0) {
          await new Promise((resolve) => setImmediate(resolve));
          if (!open() || shouldAbort()) return { ...out, status: 'aborted' };
        }
        const row = rows[i];
        const r = compute(row);
        if (r.status !== 'update') {
          out[r.status] += 1;
          if (r.status !== 'user' && row.shot_type_source !== 'skip') changes.push({ row, fields: { shot_type_source: 'skip' }, skip: true });
        } else if (Object.entries(r.fields).some(([k, v]) => (row[k] ?? null) !== (v ?? null))) changes.push({ row, fields: r.fields });
      }
      if (!open() || shouldAbort()) return { ...out, status: 'aborted' };

      if (this.db) {
        this.db.exec('BEGIN IMMEDIATE');
        try {
          for (const { row, fields, skip } of changes) {
            const cols = Object.keys(fields);
            // skip a row whose type changed while we were computing, and never touch a user's choice
            const done = Number(this.db.prepare(
              `UPDATE shots SET ${cols.map((c) => `${c} = ?`).join(', ')} WHERE id = ? AND shot_type IS ? AND COALESCE(shot_type_source, '') != 'user'`
            ).run(...cols.map((c) => fields[c] ?? null), row.id, row.shot_type ?? null).changes || 0);
            if (!skip) out.updated += done;
          }
          this._setShotTypeKey(key);
          this.db.exec('COMMIT');
        } catch (err) {
          try { this.db.exec('ROLLBACK'); } catch {}
          throw err;
        }
      } else {
        const before = new Map(this._fallbackRows);
        try {
          for (const { row, fields, skip } of changes) {
            const cur = this._fallbackRows.get(row.id);
            if (!cur || (cur.shot_type ?? null) !== (row.shot_type ?? null) || cur.shot_type_source === 'user') continue;
            this._fallbackRows.set(row.id, { ...cur, ...fields });
            if (!skip) out.updated += 1;
          }
          this._writeFallback();
          this._setShotTypeKey(key);
        } catch (err) {
          this._fallbackRows = before;
          throw err;
        }
      }
      return { ...out, status: 'done' };
    } catch (err) {
      return { ...out, updated: 0, status: 'failed', error: err.message };
    }
  }

  /**
   * Soft-delete stored taps (see engine/shotTypeHistory.js tapRowMatcher), once per `key`, so a row the user
   * restores stays restored. Rows marked go-to or tagged by the user are left alone (tags_json only ever holds
   * the user's tags: the automatic contact tag is worked out for display). Clips stay linked. Backed up first,
   * written in one transaction, never throws.
   */
  hideTapShots({ key, matches }) {
    const out = { status: 'current', hidden: 0, ids: [], backup: null };
    const keyFile = this._fallbackFile ? `${this._fallbackFile}.taps` : null;
    const untouched = (r) => !r.deleted && !r.is_goto && !r.tags_json;
    try {
      if (this.backend === 'sqlite' && !this.db) return out;
      let done = null;
      if (this.db) done = this.db.prepare("SELECT value FROM meta WHERE key = 'tap_hide'").get()?.value;
      else if (keyFile && fs.existsSync(keyFile)) done = fs.readFileSync(keyFile, 'utf8');
      if (done === key) return out;
      const rows = this.db ? this.db.prepare('SELECT * FROM shots WHERE carry_yds < 3.05').all() : [...this._fallbackRows.values()];
      const ids = rows.filter((r) => untouched(r) && matches(r)).map((r) => r.id);
      if (ids.length) out.backup = this._backupOnce('pre-tap-hide');

      if (this.db) {
        this.db.exec('BEGIN IMMEDIATE');
        try {
          const stmt = this.db.prepare('UPDATE shots SET deleted = 1 WHERE id = ?');
          for (const id of ids) stmt.run(id);
          this.db.prepare("INSERT INTO meta (key, value) VALUES ('tap_hide', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(key);
          this.db.exec('COMMIT');
        } catch (err) {
          try { this.db.exec('ROLLBACK'); } catch {}
          throw err;
        }
      } else {
        const before = new Map(this._fallbackRows);
        try {
          for (const id of ids) this._fallbackRows.set(id, { ...this._fallbackRows.get(id), deleted: 1 });
          this._writeFallback();
          if (keyFile) fs.writeFileSync(keyFile, key, 'utf8');
        } catch (err) {
          this._fallbackRows = before;
          throw err;
        }
      }
      return { ...out, status: 'done', hidden: ids.length, ids };
    } catch (err) {
      return { ...out, status: 'failed', error: err.message };
    }
  }

  /** Overwrite a row's shot type (including a user's earlier choice, when they pick again). */
  setShotType(id, type, source) {
    if (!id) return false;
    if (this.db) {
      return Number(this.db.prepare('UPDATE shots SET shot_type = ?, shot_type_source = ? WHERE id = ?').run(type ?? null, source ?? null, id).changes || 0) > 0;
    }
    const r = this._fallbackRows.get(id);
    if (!r) return false;
    Object.assign(r, { shot_type: type ?? null, shot_type_source: source ?? null });
    this._saveFallback();
    return true;
  }

  /** The player's earlier unflagged short shots of one club + loft tag + type, newest first (for "your usual"). */
  getShortBaselineRows({ club, loft = null, type, beforeTs = null, excludeId = null, limit = BASELINE_WINDOW } = {}) {
    if (!club || !isShortType(type)) return [];
    const isLob = (r) => r.vla >= 40 && r.smash !== null && r.smash < 0.85;
    const usable = (r) => !r.deleted && r.practice_mode !== 'almost' && r.strike_location !== 'thin' && r.strike_location !== 'fat' && !isLob(r);
    let rows;
    if (this.db) {
      // over-fetch: flagged shots and lobs are dropped afterwards
      rows = this.db.prepare(`
        SELECT vla, back_spin, descent_deg, smash, carry_yds, total_yds, strike_location, practice_mode, deleted
        FROM shots WHERE club = ? AND shot_type = ? AND loft_deg IS ? AND (? IS NULL OR ts < ?) AND id IS NOT ?
        ORDER BY ts DESC LIMIT ?
      `).all(club, type, loft, beforeTs, beforeTs, excludeId, limit * 3);
    } else {
      rows = [...this._fallbackRows.values()]
        .filter((r) => r.club === club && r.shot_type === type && (r.loft_deg ?? null) === loft && (!beforeTs || r.ts < beforeTs) && r.id !== excludeId)
        .sort((a, b) => String(b.ts).localeCompare(String(a.ts)));
    }
    return rows.filter(usable).slice(0, limit);
  }

  setGameLabQuarantineIds(ids) {
    this._gameLabQuarantineIds = ids instanceof Set
      ? new Set(ids)
      : new Set(Array.isArray(ids) ? ids.filter((x) => typeof x === 'string' && x) : []);
  }

  upsertShot(analyzed, extra = {}) {
    if (!analyzed || !analyzed.id) return null;
    if (analyzed.isDemo || analyzed.isPreviewSeed || isSyntheticRawShot(analyzed.raw)) return null;
    const rawDrill = String(extra.drillId || analyzed.drillId || '').toLowerCase();
    if (analyzed.isKids || extra.isKids || analyzed.practiceMode === 'kids' || isKidsZoneRawShot(analyzed.raw) || rawDrill.startsWith('kids-')) {
      return null;
    }
    const qSet = extra.quarantineIds instanceof Set
      ? extra.quarantineIds
      : (Array.isArray(extra.quarantineIds) ? new Set(extra.quarantineIds) : this._gameLabQuarantineIds);
    if (analyzed.isGameLabArcade || extra.isGameLabArcade || isQuarantinedGameLabShot(analyzed.raw, qSet)) {
      return null;
    }
    if (analyzed.isPutt || analyzed.activeClub === 'PT') {
      return null;
    }
    const row = rowFromAnalyzed(analyzed, extra);

    if (this.db) {
      const stmt = this.db.prepare(`
        INSERT INTO shots (
          id, ts, session_date, club, predicted_club, confirmed_club, confidence,
          practice_mode, feel_id, drill_id, source,
          ball_speed, club_speed, smash, vla, hla, total_spin, back_spin, spin_axis,
          aoa, path, face_to_target, face_to_path, est_dyn_loft, est_shaft_lean,
          carry_yds, total_yds, apex_ft, descent_deg, curve_yds, offline_yds,
          shot_shape, delivery_id, delivery_name, strike_location,
          score, sg_shot, left_on_table_yds, clip_dtl, clip_fo, is_goto, tags_json, session_id, club_source, raw_json,
          shot_type, shot_type_source, loft_deg, target_yds
        ) VALUES (
          ?, ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?,
          ?, ?, ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?,
          ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?
        )
        ON CONFLICT(id) DO UPDATE SET
          club = CASE WHEN excluded.confirmed_club IS NULL AND shots.confirmed_club IS NOT NULL THEN shots.club ELSE excluded.club END,
          predicted_club = excluded.predicted_club,
          confirmed_club = COALESCE(excluded.confirmed_club, shots.confirmed_club),
          confidence = excluded.confidence,
          practice_mode = CASE WHEN excluded.source = 'simwatch_history' AND shots.practice_mode != 'real' THEN shots.practice_mode ELSE excluded.practice_mode END,
          feel_id = COALESCE(excluded.feel_id, shots.feel_id),
          drill_id = COALESCE(excluded.drill_id, shots.drill_id),
          face_to_target = CASE WHEN excluded.confirmed_club IS NULL AND shots.confirmed_club IS NOT NULL THEN shots.face_to_target ELSE excluded.face_to_target END,
          face_to_path = CASE WHEN excluded.confirmed_club IS NULL AND shots.confirmed_club IS NOT NULL THEN shots.face_to_path ELSE excluded.face_to_path END,
          est_dyn_loft = CASE WHEN excluded.confirmed_club IS NULL AND shots.confirmed_club IS NOT NULL THEN shots.est_dyn_loft ELSE excluded.est_dyn_loft END,
          est_shaft_lean = CASE WHEN excluded.confirmed_club IS NULL AND shots.confirmed_club IS NOT NULL THEN shots.est_shaft_lean ELSE excluded.est_shaft_lean END,
          carry_yds = excluded.carry_yds,
          total_yds = excluded.total_yds,
          apex_ft = excluded.apex_ft,
          descent_deg = excluded.descent_deg,
          curve_yds = excluded.curve_yds,
          offline_yds = excluded.offline_yds,
          shot_shape = excluded.shot_shape,
          delivery_id = CASE WHEN excluded.confirmed_club IS NULL AND shots.confirmed_club IS NOT NULL THEN shots.delivery_id ELSE excluded.delivery_id END,
          delivery_name = CASE WHEN excluded.confirmed_club IS NULL AND shots.confirmed_club IS NOT NULL THEN shots.delivery_name ELSE excluded.delivery_name END,
          strike_location = CASE WHEN excluded.confirmed_club IS NULL AND shots.confirmed_club IS NOT NULL THEN shots.strike_location ELSE excluded.strike_location END,
          score = CASE WHEN excluded.confirmed_club IS NULL AND shots.confirmed_club IS NOT NULL THEN shots.score ELSE excluded.score END,
          sg_shot = CASE WHEN excluded.confirmed_club IS NULL AND shots.confirmed_club IS NOT NULL THEN shots.sg_shot ELSE excluded.sg_shot END,
          left_on_table_yds = CASE WHEN excluded.confirmed_club IS NULL AND shots.confirmed_club IS NOT NULL THEN shots.left_on_table_yds ELSE excluded.left_on_table_yds END,
          clip_dtl = COALESCE(excluded.clip_dtl, shots.clip_dtl),
          clip_fo = COALESCE(excluded.clip_fo, shots.clip_fo),
          is_goto = MAX(shots.is_goto, excluded.is_goto),
          deleted = COALESCE(shots.deleted, 0),
          tags_json = COALESCE(excluded.tags_json, shots.tags_json),
          session_id = COALESCE(shots.session_id, excluded.session_id),
          club_source = CASE WHEN excluded.confirmed_club IS NULL AND shots.confirmed_club IS NOT NULL THEN 'confirmed' ELSE excluded.club_source END,
          raw_json = CASE WHEN excluded.confirmed_club IS NULL AND shots.confirmed_club IS NOT NULL THEN shots.raw_json ELSE excluded.raw_json END,
          shot_type = CASE WHEN shots.shot_type_source = 'user' AND COALESCE(excluded.shot_type_source, '') != 'user' THEN shots.shot_type ELSE excluded.shot_type END,
          shot_type_source = CASE WHEN shots.shot_type_source = 'user' THEN shots.shot_type_source ELSE excluded.shot_type_source END,
          loft_deg = CASE WHEN excluded.club != shots.club AND NOT (excluded.confirmed_club IS NULL AND shots.confirmed_club IS NOT NULL) THEN excluded.loft_deg ELSE COALESCE(shots.loft_deg, excluded.loft_deg) END,
          target_yds = COALESCE(excluded.target_yds, shots.target_yds)
      `);
      stmt.run(
        row.id, row.ts, row.session_date, row.club, row.predicted_club, row.confirmed_club, row.confidence,
        row.practice_mode, row.feel_id, row.drill_id, row.source,
        row.ball_speed, row.club_speed, row.smash, row.vla, row.hla, row.total_spin, row.back_spin, row.spin_axis,
        row.aoa, row.path, row.face_to_target, row.face_to_path, row.est_dyn_loft, row.est_shaft_lean,
        row.carry_yds, row.total_yds, row.apex_ft, row.descent_deg, row.curve_yds, row.offline_yds,
        row.shot_shape, row.delivery_id, row.delivery_name, row.strike_location,
        row.score, row.sg_shot, row.left_on_table_yds, row.clip_dtl, row.clip_fo, row.is_goto, row.tags_json, row.session_id, row.club_source, row.raw_json,
        row.shot_type, row.shot_type_source, row.loft_deg, row.target_yds
      );
      if (this._rollKey) this._markRoll(row.id, this._rollKey);
    } else {
      const prev = this._fallbackRows.get(row.id);
      const keepConfirmed = Boolean(prev && !row.confirmed_club && prev.confirmed_club);
      this._fallbackRows.set(row.id, prev ? {
        ...prev,
        ...row,
        ts: prev.ts || row.ts,
        session_date: prev.session_date || row.session_date,
        source: prev.source || row.source,
        club: keepConfirmed ? prev.club : row.club,
        predicted_club: row.predicted_club,
        confirmed_club: row.confirmed_club || prev.confirmed_club,
        club_source: keepConfirmed ? 'confirmed' : row.club_source,
        practice_mode: (row.source === 'simwatch_history' && prev.practice_mode && prev.practice_mode !== 'real')
          ? prev.practice_mode
          : row.practice_mode,
        feel_id: row.feel_id || prev.feel_id,
        drill_id: row.drill_id || prev.drill_id,
        face_to_target: keepConfirmed ? prev.face_to_target : row.face_to_target,
        face_to_path: keepConfirmed ? prev.face_to_path : row.face_to_path,
        est_dyn_loft: keepConfirmed ? prev.est_dyn_loft : row.est_dyn_loft,
        est_shaft_lean: keepConfirmed ? prev.est_shaft_lean : row.est_shaft_lean,
        delivery_id: keepConfirmed ? prev.delivery_id : row.delivery_id,
        delivery_name: keepConfirmed ? prev.delivery_name : row.delivery_name,
        strike_location: keepConfirmed ? prev.strike_location : row.strike_location,
        score: keepConfirmed ? prev.score : row.score,
        sg_shot: keepConfirmed ? prev.sg_shot : row.sg_shot,
        left_on_table_yds: keepConfirmed ? prev.left_on_table_yds : row.left_on_table_yds,
        raw_json: keepConfirmed ? prev.raw_json : row.raw_json,
        clip_dtl: row.clip_dtl || prev.clip_dtl,
        clip_fo: row.clip_fo || prev.clip_fo,
        is_goto: Math.max(prev.is_goto || 0, row.is_goto || 0),
        tags_json: row.tags_json || prev.tags_json || null,
        session_id: prev.session_id || row.session_id || null,
        deleted: prev.deleted ? 1 : 0,
        shot_type: prev.shot_type_source === 'user' && row.shot_type_source !== 'user' ? prev.shot_type : row.shot_type,
        shot_type_source: prev.shot_type_source === 'user' ? 'user' : row.shot_type_source,
        loft_deg: row.club !== prev.club && !(!row.confirmed_club && prev.confirmed_club) ? row.loft_deg : (prev.loft_deg ?? row.loft_deg),
        target_yds: row.target_yds ?? prev.target_yds ?? null,
      } : row);
      if (this._rollKey) this._markRoll(row.id, this._rollKey);
      if (!extra._deferSave) {
        this._saveFallback();
      }
    }
    return row;
  }

  getShotById(id, { includeDeleted = false } = {}) {
    if (!id) return null;
    if (this.db) {
      const sql = includeDeleted
        ? 'SELECT * FROM shots WHERE id = ?'
        : 'SELECT * FROM shots WHERE id = ? AND COALESCE(deleted, 0) = 0';
      return this.db.prepare(sql).get(id) || null;
    }
    const r = this._fallbackRows.get(id) || null;
    if (!r) return null;
    return includeDeleted || !r.deleted ? r : null;
  }

  /**
   * The user unconfirmed this shot's club: clear confirmed_club (upsertShot never clears it) and mark the
   * label a guess again. The caller re-analyzes and upserts the shot afterwards.
   */
  clearConfirmedClub(id) {
    if (!id) return false;
    if (this.db) {
      const res = this.db.prepare("UPDATE shots SET confirmed_club = NULL, club_source = 'guess' WHERE id = ?").run(id);
      return Number(res && res.changes) > 0;
    }
    const r = this._fallbackRows.get(id);
    if (!r) return false;
    this._fallbackRows.set(id, { ...r, confirmed_club: null, club_source: 'guess' });
    this._saveFallback();
    return true;
  }

  isDeleted(id) {
    if (!id) return false;
    if (this.db) {
      const row = this.db.prepare('SELECT deleted FROM shots WHERE id = ?').get(id);
      return Boolean(row && row.deleted);
    }
    const r = this._fallbackRows.get(id);
    return Boolean(r && r.deleted);
  }

  updateClipByTs(ts, clipName) {
    if (!ts || !clipName) return false;
    const { dtl, fo } = deriveSiblingClips(clipName);
    if (this.db) {
      const res = this.db.prepare(
        'UPDATE shots SET clip_dtl = COALESCE(?, clip_dtl), clip_fo = COALESCE(?, clip_fo) WHERE ts = ?'
      ).run(dtl, fo, ts);
      return Number(res.changes || 0) > 0;
    }
    let hit = false;
    for (const r of this._fallbackRows.values()) {
      if (r.ts === ts) {
        r.clip_dtl = dtl || r.clip_dtl;
        r.clip_fo = fo || r.clip_fo;
        hit = true;
      }
    }
    if (hit) this._saveFallback();
    return hit;
  }

  markGoTo(id, isGoTo = true) {
    if (!id) return false;
    const val = isGoTo ? 1 : 0;
    if (this.db) {
      const res = this.db.prepare('UPDATE shots SET is_goto = ? WHERE id = ? AND COALESCE(deleted, 0) = 0').run(val, id);
      return Number(res.changes || 0) > 0;
    }
    const r = this._fallbackRows.get(id);
    if (!r || r.deleted) return false;
    r.is_goto = val;
    this._saveFallback();
    return true;
  }

  updateShotTags(id, tagsPatch) {
    if (!id) return null;
    const existing = this.getShotById(id, { includeDeleted: false });
    if (!existing) return null;
    const prevTags = parseShotTags(existing.tags_json) || {};
    const merged = (tagsPatch && typeof tagsPatch === 'object' && !Array.isArray(tagsPatch))
      ? sanitizeShotTags({ ...prevTags, ...tagsPatch })
      : null;
    const jsonStr = merged ? JSON.stringify(merged) : null;
    if (this.db) {
      this.db.prepare('UPDATE shots SET tags_json = ? WHERE id = ? AND COALESCE(deleted, 0) = 0').run(jsonStr, id);
      return merged;
    }
    const r = this._fallbackRows.get(id);
    if (!r || r.deleted) return null;
    r.tags_json = jsonStr;
    this._saveFallback();
    return merged;
  }

  _queryShots({ club = null, mode = null, days = null, feelId = null, quality = 'all', includeDeleted = false, limit = 2000, scope = 'full' } = {}) {
    let cutoffDate = null;
    if (Number.isFinite(days) && days > 0) {
      const d = new Date(Date.now() - days * 86400 * 1000);
      cutoffDate = d.toISOString().slice(0, 10);
    }
    const safeLimit = Math.max(1, Math.min(10000, Number(limit) || 2000));

    if (this.db) {
      const where = [];
      const params = [];
      if (!includeDeleted) where.push('COALESCE(deleted, 0) = 0');
      where.push("COALESCE(shot_type, '') != 'putt'"); // retyped to putt: treated like a live putt, never listed
      if (scope === 'full') where.push(FULL_SQL);
      else if (scope === 'short') where.push(SHORT_SQL);
      if (club && club !== 'ALL') { where.push('club = ?'); params.push(club); }
      if (mode && mode !== 'all') { where.push('practice_mode = ?'); params.push(mode); }
      if (cutoffDate) { where.push('session_date >= ?'); params.push(cutoffDate); }
      if (feelId) { where.push('feel_id = ?'); params.push(feelId); }
      if (quality === 'full') {
        where.push('club_speed IS NOT NULL AND club_speed > 0');
      } else if (quality === 'center') {
        where.push("strike_location = 'center'");
      }
      const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
      params.push(safeLimit);
      return this.db.prepare(`SELECT * FROM shots ${clause} ORDER BY ts DESC LIMIT ?`).all(...params);
    }

    return [...this._fallbackRows.values()]
      .filter((r) => (includeDeleted || !r.deleted))
      .filter((r) => r.shot_type !== 'putt' && (scope === 'full' ? isFullRow(r) : scope === 'short' ? isShortRow(r) : true))
      .filter((r) => (!club || club === 'ALL' || r.club === club))
      .filter((r) => (!mode || mode === 'all' || r.practice_mode === mode))
      .filter((r) => (!cutoffDate || r.session_date >= cutoffDate))
      .filter((r) => (!feelId || r.feel_id === feelId))
      .filter((r) => (!quality || quality === 'all' || (quality === 'full' ? (typeof r.club_speed === 'number' && r.club_speed > 0) : quality === 'center' ? r.strike_location === 'center' : true)))
      .sort((a, b) => String(b.ts).localeCompare(String(a.ts)))
      .slice(0, safeLimit);
  }

  softDeleteShot(id) {
    if (!id) return false;
    if (this.db) {
      const res = this.db.prepare('UPDATE shots SET deleted = 1 WHERE id = ? AND COALESCE(deleted, 0) = 0').run(id);
      return Number(res.changes || 0) > 0;
    }
    const r = this._fallbackRows.get(id);
    if (!r || r.deleted) return false;
    r.deleted = 1;
    this._saveFallback();
    return true;
  }

  getDeletedShots({ club = null, sessionDate = null } = {}) {
    if (this.db) {
      const where = ['COALESCE(deleted, 0) = 1'];
      const params = [];
      if (club && club !== 'ALL') { where.push('club = ?'); params.push(club); }
      if (sessionDate) { where.push('session_date = ?'); params.push(sessionDate); }
      return this.db.prepare(`SELECT * FROM shots WHERE ${where.join(' AND ')} ORDER BY ts DESC`).all(...params);
    }
    return [...this._fallbackRows.values()]
      .filter((r) => Boolean(r.deleted))
      .filter((r) => (!club || club === 'ALL' || r.club === club))
      .filter((r) => (!sessionDate || r.session_date === sessionDate))
      .sort((a, b) => String(b.ts).localeCompare(String(a.ts)));
  }

  restoreDeletedShots({ club = null } = {}) {
    if (this.db) {
      const sql = (club && club !== 'ALL')
        ? 'UPDATE shots SET deleted = 0 WHERE COALESCE(deleted, 0) = 1 AND club = ?'
        : 'UPDATE shots SET deleted = 0 WHERE COALESCE(deleted, 0) = 1';
      const res = (club && club !== 'ALL') ? this.db.prepare(sql).run(club) : this.db.prepare(sql).run();
      return Number(res.changes || 0);
    }
    let count = 0;
    for (const r of this._fallbackRows.values()) {
      if (r.deleted && (!club || club === 'ALL' || r.club === club)) {
        r.deleted = 0;
        count += 1;
      }
    }
    if (count > 0) this._saveFallback();
    return count;
  }

  getDeletedCount({ club = null } = {}) {
    if (this.db) {
      const row = (club && club !== 'ALL')
        ? this.db.prepare('SELECT COUNT(*) AS cnt FROM shots WHERE COALESCE(deleted, 0) = 1 AND club = ?').get(club)
        : this.db.prepare('SELECT COUNT(*) AS cnt FROM shots WHERE COALESCE(deleted, 0) = 1').get();
      return Number(row?.cnt || 0);
    }
    let cnt = 0;
    for (const r of this._fallbackRows.values()) {
      if (r.deleted && (!club || club === 'ALL' || r.club === club)) cnt += 1;
    }
    return cnt;
  }

  restoreShotById(id) {
    if (!id) return null;
    if (this.db) {
      const res = this.db.prepare('UPDATE shots SET deleted = 0 WHERE id = ? AND COALESCE(deleted, 0) = 1').run(id);
      if (Number(res.changes || 0) <= 0) return null;
      return this.getShotById(id, { includeDeleted: false });
    }
    const r = this._fallbackRows.get(id);
    if (!r || !r.deleted) return null;
    r.deleted = 0;
    this._saveFallback();
    return r;
  }

  defaultSessionName(date = new Date()) {
    const dt = date instanceof Date ? date : new Date(date);
    try {
      const monDay = dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const tm = dt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
      return `${monDay} · ${tm}`;
    } catch {
      return dt.toISOString().slice(0, 16).replace('T', ' · ');
    }
  }

  _enrichSession(sesRow) {
    if (!sesRow) return null;
    let shots = [];
    if (this.db) {
      shots = this.db.prepare(
        "SELECT ts, club, carry_yds, score, sg_shot, shot_type FROM shots WHERE session_id = ? AND COALESCE(deleted, 0) = 0 AND COALESCE(shot_type, '') != 'putt'"
      ).all(sesRow.id);
    } else {
      shots = [...this._fallbackRows.values()].filter((r) => !r.deleted && r.shot_type !== 'putt' && r.session_id === sesRow.id);
    }
    const full = shots.filter(isFullRow); // chips and pitches are counted, not averaged
    const avgOf = (vals, d = 1) => {
      const nums = vals.filter((v) => typeof v === 'number' && Number.isFinite(v));
      if (!nums.length) return null;
      const p = 10 ** d;
      return Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * p) / p;
    };
    const maxOf = (vals, d = 0) => {
      const nums = vals.filter((v) => typeof v === 'number' && Number.isFinite(v));
      if (!nums.length) return null;
      const p = 10 ** d;
      return Math.round(Math.max(...nums) * p) / p;
    };
    const clubSet = [];
    const seenClubs = new Set();
    for (const r of shots) {
      if (r.club && !seenClubs.has(r.club)) {
        seenClubs.add(r.club);
        clubSet.push(r.club);
      }
    }
    return {
      id: sesRow.id,
      name: sesRow.name,
      notes: sesRow.notes || null,
      practiceMode: sesRow.practice_mode || 'real',
      status: sesRow.status || 'open',
      startedAt: sesRow.started_at,
      endedAt: sesRow.ended_at || null,
      shotCount: shots.length,
      lastShotAt: shots.reduce((last, r) => (r.ts && String(r.ts) > (last || '') ? r.ts : last), null),
      shortGame: shots.length - full.length,
      avgScore: avgOf(full.map((r) => r.score), 0),
      avgCarry: avgOf(full.map((r) => r.carry_yds), 1),
      avgSg: avgOf(full.map((r) => r.sg_shot), 2),
      bestScore: maxOf(full.map((r) => r.score), 0),
      bestCarry: maxOf(full.map((r) => r.carry_yds), 1),
      clubs: clubSet,
    };
  }

  startSession({ name = null, notes = null, practiceMode = 'real' } = {}) {
    const now = new Date();
    const id = `ses_${now.getTime().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const cleanName = (typeof name === 'string' && name.trim()) ? name.trim().slice(0, 80) : this.defaultSessionName(now);
    const cleanNotes = (typeof notes === 'string' && notes.trim()) ? notes.trim().slice(0, 400) : null;
    const cleanMode = (typeof practiceMode === 'string' && practiceMode.trim()) ? practiceMode.trim().slice(0, 24) : 'real';
    const startedAt = now.toISOString();

    if (this.db) {
      this.db.prepare(
        'INSERT INTO sessions (id, name, notes, practice_mode, status, started_at, ended_at) VALUES (?, ?, ?, ?, ?, ?, NULL)'
      ).run(id, cleanName, cleanNotes, cleanMode, 'open', startedAt);
      return this.getSessionById(id);
    }

    const ses = {
      id,
      name: cleanName,
      notes: cleanNotes,
      practice_mode: cleanMode,
      status: 'open',
      started_at: startedAt,
      ended_at: null,
    };
    this._fallbackSessions.set(id, ses);
    this._saveFallbackSessions();
    return this._enrichSession(ses);
  }

  getSessionById(sessionId) {
    if (!sessionId) return null;
    if (this.db) {
      const row = this.db.prepare('SELECT * FROM sessions WHERE id = ?').get(sessionId);
      return this._enrichSession(row);
    }
    const ses = this._fallbackSessions.get(sessionId);
    return this._enrichSession(ses);
  }

  getActiveSession() {
    if (this.db) {
      const row = this.db.prepare(
        "SELECT * FROM sessions WHERE status = 'open' ORDER BY started_at DESC, rowid DESC LIMIT 1"
      ).get();
      return this._enrichSession(row);
    }
    const open = [...this._fallbackSessions.values()]
      .reverse()
      .filter((s) => s && s.status === 'open')
      .sort((a, b) => String(b.started_at).localeCompare(String(a.started_at)))[0] || null;
    return this._enrichSession(open);
  }

  updateSession(sessionId, { name = undefined, notes = undefined } = {}) {
    if (!sessionId) return null;
    const cur = this.getSessionById(sessionId);
    if (!cur) return null;
    const nextName = (typeof name === 'string' && name.trim()) ? name.trim().slice(0, 80) : cur.name;
    const nextNotes = notes === undefined
      ? cur.notes
      : ((typeof notes === 'string' && notes.trim()) ? notes.trim().slice(0, 400) : null);
    if (this.db) {
      this.db.prepare('UPDATE sessions SET name = ?, notes = ? WHERE id = ?').run(nextName, nextNotes, sessionId);
      return this.getSessionById(sessionId);
    }
    const ses = this._fallbackSessions.get(sessionId);
    if (!ses) return null;
    ses.name = nextName;
    ses.notes = nextNotes;
    this._saveFallbackSessions();
    return this._enrichSession(ses);
  }

  closeSession(sessionId, { status = 'saved', name = undefined, notes = undefined } = {}) {
    if (!sessionId) return null;
    const cur = this.getSessionById(sessionId);
    if (!cur) return null;
    const cleanStatus = status === 'closed' ? 'closed' : 'saved';
    const nextName = (typeof name === 'string' && name.trim()) ? name.trim().slice(0, 80) : cur.name;
    const nextNotes = notes === undefined
      ? cur.notes
      : ((typeof notes === 'string' && notes.trim()) ? notes.trim().slice(0, 400) : null);
    const endedAt = new Date().toISOString();

    if (this.db) {
      this.db.prepare(
        'UPDATE sessions SET status = ?, name = ?, notes = ?, ended_at = ? WHERE id = ?'
      ).run(cleanStatus, nextName, nextNotes, endedAt, sessionId);
      return this.getSessionById(sessionId);
    }
    const ses = this._fallbackSessions.get(sessionId);
    if (!ses) return null;
    ses.status = cleanStatus;
    ses.name = nextName;
    ses.notes = nextNotes;
    ses.ended_at = endedAt;
    this._saveFallbackSessions();
    return this._enrichSession(ses);
  }

  listSessions({ limit = 30 } = {}) {
    const safeLimit = Math.max(1, Math.min(200, Number(limit) || 30));
    if (this.db) {
      const rows = this.db.prepare('SELECT * FROM sessions ORDER BY started_at DESC, rowid DESC LIMIT ?').all(safeLimit);
      return rows.map((r) => this._enrichSession(r));
    }
    return [...this._fallbackSessions.values()]
      .reverse()
      .sort((a, b) => String(b.started_at).localeCompare(String(a.started_at)))
      .slice(0, safeLimit)
      .map((r) => this._enrichSession(r));
  }

  getSessionShots(sessionId, { club = 'ALL', includeDeleted = false, limit = 2000 } = {}) {
    if (!sessionId) return [];
    const safeLimit = Math.max(1, Math.min(10000, Number(limit) || 2000));
    if (this.db) {
      const where = ['session_id = ?', "COALESCE(shot_type, '') != 'putt'"];
      const params = [sessionId];
      if (!includeDeleted) where.push('COALESCE(deleted, 0) = 0');
      if (club && club !== 'ALL') {
        where.push('club = ?');
        params.push(club);
      }
      params.push(safeLimit);
      return this.db.prepare(`SELECT * FROM shots WHERE ${where.join(' AND ')} ORDER BY ts DESC LIMIT ?`).all(...params);
    }
    return [...this._fallbackRows.values()]
      .filter((r) => r.session_id === sessionId && r.shot_type !== 'putt')
      .filter((r) => includeDeleted || !r.deleted)
      .filter((r) => !club || club === 'ALL' || r.club === club)
      .sort((a, b) => String(b.ts).localeCompare(String(a.ts)))
      .slice(0, safeLimit);
  }

  getRecentShotsPage({ sessionId = null, club = 'ALL', mode = 'all', page = 1, pageSize = 10, includeDeleted = false } = {}) {
    const safePageSize = Math.max(1, Math.min(50, Math.round(Number(pageSize) || 10)));
    const reqPage = Math.max(1, Math.round(Number(page) || 1));

    if (this.db) {
      const where = ["COALESCE(shot_type, '') != 'putt'"];
      const params = [];
      if (!includeDeleted) where.push('COALESCE(deleted, 0) = 0');
      if (sessionId) { where.push('session_id = ?'); params.push(sessionId); }
      if (club && club !== 'ALL') { where.push('club = ?'); params.push(club); }
      if (mode && mode !== 'all') { where.push('practice_mode = ?'); params.push(mode); }
      const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
      const cntRow = this.db.prepare(`SELECT COUNT(*) AS cnt FROM shots ${clause}`).get(...params);
      const total = Number(cntRow?.cnt || 0);
      const totalPages = Math.max(1, Math.ceil(total / safePageSize));
      const safePage = Math.min(reqPage, totalPages);
      const offset = (safePage - 1) * safePageSize;
      const shots = this.db.prepare(
        `SELECT * FROM shots ${clause} ORDER BY ts DESC LIMIT ? OFFSET ?`
      ).all(...params, safePageSize, offset);
      return {
        shots,
        total,
        page: safePage,
        pageSize: safePageSize,
        totalPages,
        deletedCount: this.getDeletedCount({ club: club && club !== 'ALL' ? club : null }),
      };
    }

    const filtered = [...this._fallbackRows.values()]
      .filter((r) => (includeDeleted || !r.deleted) && r.shot_type !== 'putt')
      .filter((r) => (!sessionId || r.session_id === sessionId))
      .filter((r) => (!club || club === 'ALL' || r.club === club))
      .filter((r) => (!mode || mode === 'all' || r.practice_mode === mode))
      .sort((a, b) => String(b.ts).localeCompare(String(a.ts)));
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / safePageSize));
    const safePage = Math.min(reqPage, totalPages);
    const offset = (safePage - 1) * safePageSize;
    return {
      shots: filtered.slice(offset, offset + safePageSize),
      total,
      page: safePage,
      pageSize: safePageSize,
      totalPages,
      deletedCount: this.getDeletedCount({ club: club && club !== 'ALL' ? club : null }),
    };
  }

  getClubShots({ club = 'ALL', mode = 'real', days = 90, quality = 'all', limit = 200 } = {}) {
    return this._queryShots({ club, mode, days, quality, limit, scope: 'all' });
  }

  getSummary() {
    if (this.db) {
      const row = this.db.prepare(`
        SELECT
          COUNT(*) AS totalShots,
          COUNT(DISTINCT session_date) AS totalSessions,
          COUNT(DISTINCT club) AS clubsTracked,
          MIN(session_date) AS firstDate,
          MAX(session_date) AS lastDate,
          COALESCE(SUM(CASE WHEN clip_dtl IS NOT NULL OR clip_fo IS NOT NULL THEN 1 ELSE 0 END), 0) AS clipsLinked,
          COALESCE(SUM(CASE WHEN ${SHORT_SQL} THEN 1 ELSE 0 END), 0) AS shortGameShots
        FROM shots
        WHERE COALESCE(deleted, 0) = 0 AND COALESCE(shot_type, '') != 'putt'
      `).get();
      return { backend: this.backend, ...row };
    }
    const rows = [...this._fallbackRows.values()].filter((r) => !r.deleted && r.shot_type !== 'putt');
    const dates = new Set(rows.map((r) => r.session_date));
    const clubs = new Set(rows.map((r) => r.club));
    const sorted = [...dates].sort();
    return {
      backend: this.backend,
      totalShots: rows.length,
      totalSessions: dates.size,
      clubsTracked: clubs.size,
      firstDate: sorted[0] || null,
      lastDate: sorted[sorted.length - 1] || null,
      clipsLinked: rows.filter((r) => r.clip_dtl || r.clip_fo).length,
      shortGameShots: rows.filter(isShortRow).length,
    };
  }

  getClubPatterns({ club = 'ALL', mode = 'real', days = 90 } = {}) {
    const rows = this._queryShots({ club, mode, days, limit: 2000 });
    const dispersion = computeDispersionStats(rows, { club });

    const avg = (arr) => {
      const vals = arr.filter((v) => typeof v === 'number' && Number.isFinite(v));
      if (!vals.length) return null;
      return Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 100) / 100;
    };

    return {
      club,
      mode,
      days,
      shortGameCount: this._queryShots({ club, mode, days, limit: 5000, scope: 'short' }).length,
      ...dispersion,
      averages: {
        ballSpeed: avg(rows.map((r) => r.ball_speed)),
        clubSpeed: avg(rows.map((r) => r.club_speed)),
        smash: avg(rows.map((r) => r.smash)),
        vla: avg(rows.map((r) => r.vla)),
        backSpin: avg(rows.map((r) => r.back_spin)) !== null ? Math.round(avg(rows.map((r) => r.back_spin))) : null,
        aoa: avg(rows.map((r) => r.aoa)),
        path: avg(rows.map((r) => r.path)),
        estShaftLean: avg(rows.map((r) => r.est_shaft_lean)),
        carryYds: avg(rows.map((r) => r.carry_yds)),
        apexFt: avg(rows.map((r) => r.apex_ft)),
        descentDeg: avg(rows.map((r) => r.descent_deg)),
      },
    };
  }

  /**
   * A/B Active Feel Verdicts — proves with real BLP data which swing feel wins!
   */
  getFeelComparison({ club = 'ALL', mode = 'real', days = 90 } = {}) {
    const rows = this._queryShots({ club, mode, days, limit: 3000 });
    const groups = new Map();

    for (const r of rows) {
      const key = r.feel_id || '__untagged__';
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(r);
    }

    const avg = (arr, digits = 2) => {
      const vals = arr.filter((v) => typeof v === 'number' && Number.isFinite(v));
      if (!vals.length) return null;
      const p = 10 ** digits;
      return Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * p) / p;
    };

    return [...groups.entries()]
      .map(([feelId, list]) => {
        const disp = computeDispersionStats(list, { club });
        const faultCount = list.filter((r) => r.delivery_id && !NON_FAULT_DELIVERY_IDS.has(r.delivery_id)).length;
        return {
          feelId: feelId === '__untagged__' ? null : feelId,
          label: feelId === '__untagged__' ? 'Baseline (No Feel Tagged)' : feelId,
          n: list.length,
          avgScore: disp.avgScore,
          avgSg: disp.avgSg,
          avgSmash: avg(list.map((r) => r.smash), 2),
          avgCarry: avg(list.map((r) => r.carry_yds), 1),
          avgShaftLean: avg(list.map((r) => r.est_shaft_lean), 1),
          width80Yds: disp.ellipse80 ? disp.ellipse80.widthYds : null,
          faultPct: Math.round((faultCount / list.length) * 100),
          lastUsed: list[0] ? list[0].session_date : null,
        };
      })
      .sort((a, b) => {
        if (a.feelId === null) return 1;
        if (b.feelId === null) return -1;
        return (b.avgScore ?? -1) - (a.avgScore ?? -1);
      });
  }

  /**
   * Multi-session daily trend series for long-term skill tracking.
   */
  getSessionTrends({ club = 'ALL', mode = 'real', days = null, limit = 30 } = {}) {
    const rows = this._queryShots({ club, mode, days, limit: 5000 });
    const byDate = new Map();
    for (const r of rows) {
      if (!byDate.has(r.session_date)) byDate.set(r.session_date, []);
      byDate.get(r.session_date).push(r);
    }

    const avg = (arr, d = 1) => {
      const vals = arr.filter((v) => typeof v === 'number' && Number.isFinite(v));
      if (!vals.length) return null;
      const p = 10 ** d;
      return Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * p) / p;
    };

    return [...byDate.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-limit)
      .map(([date, list]) => {
        const faults = list.filter((r) => r.delivery_id && !NON_FAULT_DELIVERY_IDS.has(r.delivery_id)).length;
        return {
          date,
          n: list.length,
          avgScore: avg(list.map((r) => r.score), 0),
          avgSmash: avg(list.map((r) => r.smash), 2),
          avgCarry: avg(list.map((r) => r.carry_yds), 1),
          avgShaftLean: avg(list.map((r) => r.est_shaft_lean), 1),
          avgSg: avg(list.map((r) => r.sg_shot), 2),
          faultPct: Math.round((faults / list.length) * 100),
        };
      });
  }

  /**
   * Warmup & Fatigue Curve — buckets shots by within-session shot index (1-10, 11-25, 26-45, 46-70, 71+).
   */
  getFatigueCurve({ mode = 'real', days = 90 } = {}) {
    const rows = this._queryShots({ mode, days, limit: 5000, scope: 'all' }); // every swing counts toward fatigue
    const byDate = new Map();
    for (const r of rows) {
      if (!byDate.has(r.session_date)) byDate.set(r.session_date, []);
      byDate.get(r.session_date).push(r);
    }

    const buckets = [
      { id: '1-10', label: 'Warmup (1–10)', min: 1, max: 10, rows: [] },
      { id: '11-25', label: 'Dialed In (11–25)', min: 11, max: 25, rows: [] },
      { id: '26-45', label: 'Peak Window (26–45)', min: 26, max: 45, rows: [] },
      { id: '46-70', label: 'Late Session (46–70)', min: 46, max: 70, rows: [] },
      { id: '71+', label: 'Fatigue Zone (71+)', min: 71, max: 9999, rows: [] },
    ];

    for (const list of byDate.values()) {
      list.sort((a, b) => String(a.ts).localeCompare(String(b.ts)));
      list.forEach((shot, i) => {
        const num = i + 1;
        const b = buckets.find((x) => num >= x.min && num <= x.max);
        if (b && isFullRow(shot)) b.rows.push(shot);
      });
    }

    const avg = (arr, d = 1) => {
      const vals = arr.filter((v) => typeof v === 'number' && Number.isFinite(v));
      if (!vals.length) return null;
      const p = 10 ** d;
      return Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * p) / p;
    };

    return buckets.map((b) => ({
      id: b.id,
      label: b.label,
      n: b.rows.length,
      avgScore: avg(b.rows.map((r) => r.score), 0),
      avgSmash: avg(b.rows.map((r) => r.smash), 2),
      avgSg: avg(b.rows.map((r) => r.sg_shot), 2),
    }));
  }

  /**
   * 14-Club Bag Gapping & Stopping-Power Report (with quality/category filters, ±2σ outlier trim, and dead-zone gap alerts).
   */
  getBagGapping({ mode = 'real', days = 180, quality = 'all', category = 'all', trimOutliers = false } = {}) {
    const rows = this._queryShots({ mode, days, quality, limit: 5000 });
    const byClub = new Map();
    for (const r of rows) {
      if (!byClub.has(r.club)) byClub.set(r.club, []);
      byClub.get(r.club).push(r);
    }

    const avg = (arr, d = 1) => {
      const vals = arr.filter((v) => typeof v === 'number' && Number.isFinite(v));
      if (!vals.length) return null;
      const p = 10 ** d;
      return Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * p) / p;
    };

    const medianOf = (arr) => {
      const s = [...arr].sort((a, b) => a - b);
      const mid = Math.floor(s.length / 2);
      return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
    };

    const trimList = (rawList) => {
      if (!trimOutliers || rawList.length < 4) return { list: rawList, trimmed: 0 };
      const flightPool = rawList.filter((r) => typeof r.carry_yds === 'number' && Number.isFinite(r.carry_yds) && r.carry_yds > 5);
      if (flightPool.length < 2) {
        return flightPool.length === 1
          ? { list: flightPool, trimmed: rawList.length - 1 }
          : { list: rawList, trimmed: 0 };
      }
      const basePool = flightPool;
      const carries = basePool.map((r) => r.carry_yds).filter((v) => typeof v === 'number' && Number.isFinite(v));
      if (carries.length < 4) {
        return basePool.length < rawList.length
          ? { list: basePool, trimmed: rawList.length - basePool.length }
          : { list: rawList, trimmed: 0 };
      }
      const medC = medianOf(carries);
      const madC = medianOf(carries.map((v) => Math.abs(v - medC)));
      const robustStdC = Math.max(4, madC * 1.4826);

      const offs = basePool.map((r) => r.offline_yds).filter((v) => typeof v === 'number' && Number.isFinite(v));
      const medO = offs.length >= 4 ? medianOf(offs) : 0;
      const madO = offs.length >= 4 ? medianOf(offs.map((v) => Math.abs(v - medO))) : 0;
      const robustStdO = Math.max(5, madO * 1.4826);

      const kept = basePool.filter((r) => {
        if (typeof r.carry_yds === 'number' && Number.isFinite(r.carry_yds) && Math.abs(r.carry_yds - medC) > 2.0 * robustStdC) return false;
        if (offs.length >= 4 && typeof r.offline_yds === 'number' && Number.isFinite(r.offline_yds) && Math.abs(r.offline_yds - medO) > 2.0 * robustStdO) return false;
        return true;
      });
      if (kept.length >= 2) return { list: kept, trimmed: rawList.length - kept.length };
      return basePool.length >= 2 ? { list: basePool, trimmed: rawList.length - basePool.length } : { list: rawList, trimmed: 0 };
    };

    const clubs = CLUB_ORDER.map((code) => {
      const rawList = byClub.get(code) || [];
      const { list, trimmed } = trimList(rawList);
      const disp = computeDispersionStats(list, { club: code });
      const spec = CLUB_SPECS[code];
      const avgDescent = avg(list.map((r) => r.descent_deg), 1);
      const stoppingPower = avgDescent === null ? '—'
        : avgDescent >= 47 ? 'Drop & Stop'
        : avgDescent >= 41 ? 'Holds Green'
        : 'Runs Out';

      return {
        club: code,
        label: spec ? spec.label : code,
        category: spec ? spec.category : 'iron',
        n: list.length,
        rawN: rawList.length,
        outliersTrimmed: trimmed,
        avgCarry: disp.meanCarry,
        avgTotal: avg(list.map((r) => r.total_yds), 1),
        avgBallSpeed: avg(list.map((r) => r.ball_speed), 1),
        avgClubSpeed: avg(list.map((r) => r.club_speed), 1),
        avgSmash: avg(list.map((r) => r.smash), 2),
        avgSpin: avg(list.map((r) => r.back_spin), 0),
        avgDescent,
        stoppingPower,
        width80Yds: disp.ellipse80 ? disp.ellipse80.widthYds : null,
        avgOffline: disp.meanOffline,
        avgSg: disp.avgSg,
        avgScore: disp.avgScore,
        gapToNextYds: null,
        gapAlert: null,
      };
    });

    // Compute gapping between populated consecutive clubs before category filtering
    const populated = clubs.filter((c) => c.n >= 2 && c.avgCarry !== null);
    for (let i = 0; i < populated.length - 1; i += 1) {
      const cur = populated[i];
      const next = populated[i + 1];
      const gap = Math.round((cur.avgCarry - next.avgCarry) * 10) / 10;
      cur.gapToNextYds = gap;
      if (gap < 7) {
        cur.gapAlert = `Overlap (${gap}y gap to ${next.club})`;
      } else if (gap > 22 && cur.club !== 'DR') {
        cur.gapAlert = `Big gap (${gap}y to ${next.club})`;
      }
    }

    if (typeof category === 'string' && category !== 'all' && Object.hasOwn(CLUB_CATEGORY_GROUPS, category)) {
      const allowed = new Set(CLUB_CATEGORY_GROUPS[category]);
      return clubs.filter((c) => allowed.has(c.club));
    }
    return clubs;
  }

  /**
   * 91-day chronological practice heatmap buckets for Plan / Review studios.
   */
  getPracticeHeatmap({ days = 91 } = {}) {
    const safeDays = Math.max(7, Math.min(365, Math.round(Number(days) || 91)));
    const rows = this._queryShots({ days: safeDays, limit: 10000, scope: 'all' });
    const byDate = new Map();
    for (const r of rows) {
      if (!byDate.has(r.session_date)) byDate.set(r.session_date, []);
      byDate.get(r.session_date).push(r);
    }
    const out = [];
    const now = Date.now();
    for (let i = safeDays - 1; i >= 0; i -= 1) {
      const dateStr = new Date(now - i * 86400 * 1000).toISOString().slice(0, 10);
      const list = byDate.get(dateStr) || [];
      const scores = list.filter(isFullRow).map((r) => r.score).filter((v) => typeof v === 'number' && Number.isFinite(v));
      const avgScore = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
      out.push({ date: dateStr, count: list.length, avgScore });
    }
    return out;
  }

  /**
   * Top standout highlights & promoted My-Go-To swings for Review & Clips studio.
   */
  getHighlights({ mode = 'real', days = 90, limit = 12 } = {}) {
    const rows = this._queryShots({ mode, days, limit: 2000 });
    if (!rows.length) return [];
    const ranked = [...rows].sort((a, b) => {
      if ((b.is_goto || 0) !== (a.is_goto || 0)) return (b.is_goto || 0) - (a.is_goto || 0);
      const bClip = (b.clip_dtl || b.clip_fo) ? 1 : 0;
      const aClip = (a.clip_dtl || a.clip_fo) ? 1 : 0;
      if (bClip !== aClip) return bClip - aClip;
      if ((b.sg_shot ?? -99) !== (a.sg_shot ?? -99)) return (b.sg_shot ?? -99) - (a.sg_shot ?? -99);
      return (b.score ?? -1) - (a.score ?? -1);
    });
    return ranked.slice(0, Math.max(1, Math.min(50, Number(limit) || 12)));
  }

  /**
   * SG category breakdown across Tee (Woods), Approach (Hybrids/Irons), and Scoring Wedges.
   */
  getSgByCategory({ mode = 'real', days = 90 } = {}) {
    const rows = this._queryShots({ mode, days, limit: 5000 });
    const cats = [
      { id: 'OTT', label: 'Off the Tee (Woods)', clubs: new Set(CLUB_CATEGORY_GROUPS.woods) },
      { id: 'APP', label: 'Approach (Hyb & Irons)', clubs: new Set([...CLUB_CATEGORY_GROUPS.hybrids, ...CLUB_CATEGORY_GROUPS.irons]) },
      { id: 'WEDGE', label: 'Scoring Wedges', clubs: new Set(CLUB_CATEGORY_GROUPS.wedges) },
    ];
    return cats.map((cat) => {
      const list = rows.filter((r) => cat.clubs.has(r.club));
      const sgVals = list.map((r) => r.sg_shot).filter((v) => typeof v === 'number' && Number.isFinite(v));
      const scores = list.map((r) => r.score).filter((v) => typeof v === 'number' && Number.isFinite(v));
      const totalSg = sgVals.length ? Math.round(sgVals.reduce((a, b) => a + b, 0) * 100) / 100 : null;
      const avgSg = sgVals.length ? Math.round((totalSg / sgVals.length) * 100) / 100 : null;
      const avgScore = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
      return { id: cat.id, label: cat.label, n: list.length, avgSg, totalSg, avgScore };
    });
  }

  /**
   * Find the player's benchmark "Best Shot" for a club (for Side-by-Side Compare vs Best).
   * Prefers Go-To / video-linked high-score shots, falling back to highest-scoring real shot.
   */
  getBestShotForClub(club, { excludeId = null, preferClip = true } = {}) {
    const preferClipInt = preferClip ? 1 : 0;
    if (this.db) {
      const where = ["COALESCE(deleted, 0) = 0", "practice_mode = 'real'", FULL_SQL];
      const params = [];
      if (club && club !== 'ALL') {
        where.push('club = ?');
        params.push(club);
      }
      if (excludeId) {
        where.push('id != ?');
        params.push(excludeId);
      }
      params.push(preferClipInt);
      return this.db.prepare(`
        SELECT * FROM shots
        WHERE ${where.join(' AND ')}
        ORDER BY
          (CASE WHEN ? AND (clip_dtl IS NOT NULL OR clip_fo IS NOT NULL) THEN 1 ELSE 0 END) DESC,
          is_goto DESC,
          COALESCE(score, -1) DESC,
          ts DESC
        LIMIT 1
      `).get(...params) || null;
    }

    const rows = [...this._fallbackRows.values()]
      .filter((r) => !r.deleted && r.practice_mode === 'real' && isFullRow(r))
      .filter((r) => !club || club === 'ALL' || r.club === club)
      .filter((r) => !excludeId || r.id !== excludeId);
    if (!rows.length) return null;

    rows.sort((a, b) => {
      const aClip = preferClip && (a.clip_dtl || a.clip_fo) ? 1 : 0;
      const bClip = preferClip && (b.clip_dtl || b.clip_fo) ? 1 : 0;
      if (aClip !== bClip) return bClip - aClip;
      if ((b.is_goto || 0) !== (a.is_goto || 0)) return (b.is_goto || 0) - (a.is_goto || 0);
      if ((b.score ?? -1) !== (a.score ?? -1)) return (b.score ?? -1) - (a.score ?? -1);
      return String(b.ts).localeCompare(String(a.ts));
    });
    return rows[0];
  }

  /**
   * Return recent shots that have linked Kinovea DTL/FO clips (for the Video Compare tab).
   */
  getRecentShotsWithClips({ club = 'ALL', limit = 40 } = {}) {
    return this._queryShots({ club, limit: 400, scope: 'all' })
      .filter((r) => r.clip_dtl || r.clip_fo)
      .slice(0, limit);
  }

  /**
   * Ingest all historical SimWatch `Swings/Sessions/YYYY-MM-DD/shots.jsonl` files into the local DB.
   */
  syncSimWatchSessions(sessionsDir, analyzeFn, opts = {}) {
    if (!sessionsDir || !fs.existsSync(sessionsDir) || typeof analyzeFn !== 'function') {
      return { filesScanned: 0, shotsImported: 0 };
    }
    const qSet = opts?.quarantineIds instanceof Set
      ? opts.quarantineIds
      : (Array.isArray(opts?.quarantineIds) ? new Set(opts.quarantineIds) : this._gameLabQuarantineIds);

    let filesScanned = 0;
    let shotsImported = 0;
    let entries;
    try {
      entries = fs.readdirSync(sessionsDir, { withFileTypes: true });
    } catch {
      return { filesScanned: 0, shotsImported: 0 };
    }

    // Prefetch existing shot IDs & clip status once to skip re-analyzing already-ingested shots
    const existing = new Map();
    if (this.db) {
      for (const r of this.db.prepare('SELECT id, clip_dtl, clip_fo FROM shots').all()) {
        existing.set(r.id, { clip_dtl: r.clip_dtl || null, clip_fo: r.clip_fo || null });
      }
    } else {
      for (const r of this._fallbackRows.values()) {
        existing.set(r.id, { clip_dtl: r.clip_dtl || null, clip_fo: r.clip_fo || null });
      }
    }

    const updateClipStmt = this.db
      ? this.db.prepare('UPDATE shots SET clip_dtl = COALESCE(clip_dtl, ?), clip_fo = COALESCE(clip_fo, ?) WHERE id = ?')
      : null;

    let fallbackDirty = false;
    const inTx = Boolean(this.db);
    if (inTx) {
      this.db.exec('BEGIN');
    }

    try {
      for (const ent of entries) {
        if (!ent.isDirectory() || !/^\d{4}-\d{2}-\d{2}$/.test(ent.name)) continue;
        const jsonlPath = path.join(sessionsDir, ent.name, 'shots.jsonl');
        if (!fs.existsSync(jsonlPath)) continue;
        filesScanned += 1;

        let lines;
        try {
          lines = fs.readFileSync(jsonlPath, 'utf8').split(/\r?\n/);
        } catch {
          continue;
        }

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;
          try {
            const raw = JSON.parse(trimmed);
            if (isKidsZoneRawShot(raw) || isSyntheticRawShot(raw) || isQuarantinedGameLabShot(raw, qSet)) continue;
            const rawShotNum = raw.shot_num ?? raw.ShotNumber;
            const parsedNum = (rawShotNum !== null && rawShotNum !== undefined && rawShotNum !== '' && typeof rawShotNum !== 'boolean')
              ? Number(rawShotNum)
              : NaN;
            const candidateId = raw.ts
              ? `${raw.ts}_${Number.isFinite(parsedNum) && parsedNum ? parsedNum : 0}`
              : null;

            if (candidateId && existing.has(candidateId)) {
              const prevClips = existing.get(candidateId);
              if (raw.clip && (!prevClips.clip_dtl || !prevClips.clip_fo)) {
                const { dtl, fo } = deriveSiblingClips(raw.clip);
                if ((dtl && !prevClips.clip_dtl) || (fo && !prevClips.clip_fo)) {
                  if (updateClipStmt) {
                    updateClipStmt.run(dtl, fo, candidateId);
                  } else {
                    const row = this._fallbackRows.get(candidateId);
                    if (row) {
                      row.clip_dtl = row.clip_dtl || dtl;
                      row.clip_fo = row.clip_fo || fo;
                      fallbackDirty = true;
                    }
                  }
                  existing.set(candidateId, {
                    clip_dtl: prevClips.clip_dtl || dtl,
                    clip_fo: prevClips.clip_fo || fo,
                  });
                }
              }
              continue;
            }

            const analyzed = analyzeFn(raw);
            if (analyzed && analyzed.id) {
              if (existing.has(analyzed.id)) {
                const prevClips = existing.get(analyzed.id);
                if (raw.clip && (!prevClips.clip_dtl || !prevClips.clip_fo)) {
                  const { dtl, fo } = deriveSiblingClips(raw.clip);
                  if ((dtl && !prevClips.clip_dtl) || (fo && !prevClips.clip_fo)) {
                    if (updateClipStmt) {
                      updateClipStmt.run(dtl, fo, analyzed.id);
                    } else {
                      const row = this._fallbackRows.get(analyzed.id);
                      if (row) {
                        row.clip_dtl = row.clip_dtl || dtl;
                        row.clip_fo = row.clip_fo || fo;
                        fallbackDirty = true;
                      }
                    }
                    existing.set(analyzed.id, {
                      clip_dtl: prevClips.clip_dtl || dtl,
                      clip_fo: prevClips.clip_fo || fo,
                    });
                  }
                }
                continue;
              }

              const inserted = this.upsertShot(analyzed, {
                source: 'simwatch_history',
                clip: raw.clip || null,
                feelId: raw.feel_id || null,
                drillId: raw.drill_id || null,
                quarantineIds: qSet,
                _deferSave: true,
              });
              if (inserted) {
                existing.set(inserted.id, {
                  clip_dtl: inserted.clip_dtl || null,
                  clip_fo: inserted.clip_fo || null,
                });
                shotsImported += 1;
                fallbackDirty = true;
              }
            }
          } catch {
            // skip torn/malformed JSONL lines
          }
        }
      }

      if (inTx) {
        this.db.exec('COMMIT');
      } else if (fallbackDirty) {
        this._saveFallback();
      }
    } catch (err) {
      if (inTx) {
        try { this.db.exec('ROLLBACK'); } catch {}
      }
      throw err;
    }

    return { filesScanned, shotsImported };
  }
}

module.exports = {
  NON_FAULT_DELIVERY_IDS,
  SwingDatabase,
  deriveSiblingClips,
  sanitizeShotTags,
  parseShotTags,
  isSyntheticRawShot,
  isQuarantinedGameLabShot,
};
