'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const engine = require('../engine');
const { SwingDatabase } = require('../engine/swingDb');

const ROOT = path.resolve(__dirname, '..');

function makeTempDir(prefix = 'shotlab-ses-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function makeRawShot({
  ts = new Date().toISOString(),
  shot_num = 1,
  club = '7I',
  speed = 116,
  vla = 17.5,
  hla = 0.5,
  spin = 6600,
  spin_axis = -2.0,
  clubSpeed = 85.0,
  aoa = -4.2,
  pathDeg = 1.6,
} = {}) {
  return {
    ts,
    shot_num,
    club,
    ball: { speed, vla, hla, spin, spin_axis },
    club_data: { speed: clubSpeed, aoa, path: pathDeg },
  };
}

test('SwingDatabase migrates legacy shots table cleanly to add sessions & session_id', () => {
  const dir = makeTempDir('shotlab-legacy-');
  const dbPath = path.join(dir, 'legacy.sqlite');
  const { DatabaseSync } = require('node:sqlite');
  const legacyDb = new DatabaseSync(dbPath);
  legacyDb.exec(`
    CREATE TABLE shots (
      id TEXT PRIMARY KEY,
      ts TEXT NOT NULL,
      session_date TEXT NOT NULL,
      club TEXT NOT NULL,
      feel_id TEXT
    );
  `);
  legacyDb.prepare('INSERT INTO shots (id, ts, session_date, club) VALUES (?, ?, ?, ?)').run(
    'legacy_1', '2026-12-01T10:00:00Z', '2026-12-01', '7I'
  );
  legacyDb.close();

  const sdb = new SwingDatabase(dbPath);
  assert.equal(sdb.backend, 'sqlite');
  const cols = sdb.db.prepare('PRAGMA table_info(shots)').all().map((c) => c.name);
  assert.ok(cols.includes('session_id'), 'Expected migrated shots.session_id column');
  assert.ok(cols.includes('deleted'), 'Expected migrated shots.deleted column');
  const tables = sdb.db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map((t) => t.name);
  assert.ok(tables.includes('sessions'), 'Expected sessions table');
  sdb.close();
  fs.rmSync(dir, { recursive: true, force: true });
});

test('SwingDatabase session lifecycle, 10-per-page pagination, targeted restore, and re-sync preservation', () => {
  const dir = makeTempDir('shotlab-ses-db-');
  const dbPath = path.join(dir, 'test.sqlite');
  const sdb = new SwingDatabase(dbPath);

  const s1 = sdb.startSession({ name: 'Morning 7I Block', notes: 'Feel flat wrist', practiceMode: 'real' });
  assert.ok(s1 && s1.id);
  assert.equal(s1.status, 'open');
  assert.equal(s1.name, 'Morning 7I Block');
  assert.equal(sdb.getActiveSession()?.id, s1.id);

  // Insert 25 shots into s1 across two clubs
  const shotIds = [];
  const baseMs = Date.parse('2026-12-13T14:00:00Z');
  for (let i = 0; i < 25; i += 1) {
    const club = i % 3 === 0 ? 'PW' : '7I';
    const raw = makeRawShot({
      ts: new Date(baseMs + i * 15000).toISOString(),
      shot_num: i + 1,
      club,
      speed: club === 'PW' ? 92 : 116,
    });
    const analyzed = engine.analyzeShot(raw, { clubOverride: club });
    assert.ok(analyzed);
    analyzed.sessionId = s1.id;
    sdb.upsertShot(analyzed, { sessionId: s1.id });
    shotIds.push(analyzed.id);
  }

  // Re-syncing existing shot with deleted=1 or different sessionId must preserve both session_id and deleted
  const targetDelId = shotIds[24]; // newest shot
  const secondDelId = shotIds[23];
  assert.equal(sdb.softDeleteShot(targetDelId), true);
  assert.equal(sdb.softDeleteShot(secondDelId), true);

  // Re-upsert targetDelId (simulating SimWatch sync)
  const rawLast = makeRawShot({ ts: new Date(baseMs + 24 * 15000).toISOString(), shot_num: 25, club: 'PW', speed: 92 });
  const reAnalyzed = engine.analyzeShot(rawLast, { clubOverride: 'PW' });
  sdb.upsertShot(reAnalyzed, { source: 'simwatch_history', sessionId: 'other_ses' });
  assert.equal(sdb.isDeleted(targetDelId), true, 'Conflict upsert must keep deleted=1');
  assert.equal(sdb.getShotById(targetDelId, { includeDeleted: true }).session_id, s1.id, 'Conflict upsert must preserve session_id');

  // Targeted restore of targetDelId must leave secondDelId deleted
  const restored = sdb.restoreShotById(targetDelId);
  assert.ok(restored);
  assert.equal(sdb.isDeleted(targetDelId), false);
  assert.equal(sdb.isDeleted(secondDelId), true);

  // Pagination checks: 24 active shots in s1 (25 minus secondDelId) -> 3 pages (10, 10, 4)
  const p1 = sdb.getRecentShotsPage({ sessionId: s1.id, page: 1, pageSize: 10 });
  assert.equal(p1.total, 24);
  assert.equal(p1.totalPages, 3);
  assert.equal(p1.page, 1);
  assert.equal(p1.shots.length, 10);
  assert.equal(p1.shots[0].id, targetDelId);

  const p2 = sdb.getRecentShotsPage({ sessionId: s1.id, page: 2, pageSize: 10 });
  assert.equal(p2.page, 2);
  assert.equal(p2.shots.length, 10);

  const pClamped = sdb.getRecentShotsPage({ sessionId: s1.id, page: 99, pageSize: 10 });
  assert.equal(pClamped.page, 3);
  assert.equal(pClamped.shots.length, 4);

  const pwOnly = sdb.getRecentShotsPage({ sessionId: s1.id, club: 'PW', page: 1, pageSize: 10 });
  assert.ok(pwOnly.shots.every((r) => r.club === 'PW'));
  assert.equal(pwOnly.total, 9);

  // Update & close s1
  sdb.updateSession(s1.id, { name: 'Renamed Morning Block' });
  const closed = sdb.closeSession(s1.id, { status: 'saved', notes: 'Locked 7I compression' });
  assert.equal(closed.status, 'saved');
  assert.equal(closed.name, 'Renamed Morning Block');
  assert.equal(closed.notes, 'Locked 7I compression');
  assert.equal(closed.shotCount, 24);
  assert.equal(sdb.getActiveSession(), null);

  // Start second session & check listSessions ordering
  const s2 = sdb.startSession({ name: 'Afternoon Wedges' });
  const list = sdb.listSessions({ limit: 10 });
  assert.equal(list.length, 2);
  assert.equal(list[0].id, s2.id);
  assert.equal(list[1].id, s1.id);
  assert.equal(list[1].shotCount, 24);
  assert.ok(list[1].clubs.includes('7I') && list[1].clubs.includes('PW'));

  sdb.close();
  fs.rmSync(dir, { recursive: true, force: true });
});

test('SwingDatabase JSON-fallback backend matches session lifecycle & pagination contracts', () => {
  const sdb = new SwingDatabase(null);
  sdb.db = null; // explicitly exercise fallback code paths
  sdb.backend = 'json-fallback';

  const s1 = sdb.startSession({ name: 'Fallback Session' });
  assert.equal(sdb.getActiveSession()?.id, s1.id);

  const ids = [];
  const baseMs = Date.parse('2026-12-13T16:00:00Z');
  for (let i = 0; i < 12; i += 1) {
    const raw = makeRawShot({ ts: new Date(baseMs + i * 10000).toISOString(), shot_num: i + 1, club: '7I' });
    const analyzed = engine.analyzeShot(raw, { clubOverride: '7I' });
    sdb.upsertShot(analyzed, { sessionId: s1.id });
    ids.push(analyzed.id);
  }
  sdb.softDeleteShot(ids[11]);
  assert.equal(sdb.getRecentShotsPage({ sessionId: s1.id, page: 2, pageSize: 10 }).shots.length, 1);
  assert.ok(sdb.restoreShotById(ids[11]));
  assert.equal(sdb.getRecentShotsPage({ sessionId: s1.id, page: 2, pageSize: 10 }).shots.length, 2);

  const closed = sdb.closeSession(s1.id, { status: 'closed' });
  assert.equal(closed.status, 'closed');
  assert.equal(sdb.getActiveSession(), null);
});

test('SwingDatabase getSessionShots supports >50 shots without truncation and preserves fallback conflict metadata', () => {
  const sdb = new SwingDatabase(null);
  sdb.db = null;
  sdb.backend = 'json-fallback';

  const s1 = sdb.startSession({ name: 'Big Session' });
  const baseMs = Date.parse('2026-12-13T18:00:00Z');
  let firstId = null;
  for (let i = 0; i < 62; i += 1) {
    const raw = makeRawShot({ ts: new Date(baseMs + i * 5000).toISOString(), shot_num: i + 1, club: '7I' });
    const analyzed = engine.analyzeShot(raw, { clubOverride: '7I' });
    if (i === 0) firstId = analyzed.id;
    sdb.upsertShot(analyzed, { source: 'live', sessionId: s1.id });
  }
  const allSesShots = sdb.getSessionShots(s1.id, { limit: 200 });
  assert.equal(allSesShots.length, 62, 'getSessionShots must not cap at 50 rows');

  // Re-upsert first shot as simwatch_history with different sessionId -> must preserve original session_id and source
  const resyncRaw = makeRawShot({ ts: new Date(baseMs).toISOString(), shot_num: 1, club: '7I' });
  const resyncAnalyzed = engine.analyzeShot(resyncRaw, { clubOverride: '7I' });
  sdb.upsertShot(resyncAnalyzed, { source: 'simwatch_history', sessionId: 'other_ses' });
  const row = sdb.getShotById(firstId);
  assert.equal(row.session_id, s1.id);
  assert.equal(row.source, 'live');
});

test('Session Controls, Undo Last, & Recent Shots Popover maintain strict CSP and IPC/UI contracts', () => {
  const html = fs.readFileSync(path.join(ROOT, 'renderer', 'index.html'), 'utf8');
  const preload = fs.readFileSync(path.join(ROOT, 'preload.js'), 'utf8');
  const mainJs = fs.readFileSync(path.join(ROOT, 'main.js'), 'utf8');

  // Strict CSP: no inline scripts and no inline on* attributes
  const scriptTags = [...html.matchAll(/<script\b([^>]*)>/gi)];
  for (const m of scriptTags) {
    assert.ok(/\bsrc\s*=/i.test(m[1]), `Found inline <script> without src: ${m[0]}`);
  }
  assert.equal(/\son[a-z]+\s*=/i.test(html), false, 'Found inline on* handler in index.html');

  for (const id of ['btn-session-ctrl', 'btn-undo-shot', 'btn-shot-log', 'shot-log-popover', 'dlg-session', 'shot-log-prev', 'shot-log-next']) {
    assert.ok(html.includes(`id="${id}"`), `Missing #${id} in index.html`);
  }

  for (const channel of [
    'shotlab:undo-last-shot',
    'shotlab:restore-shot',
    'shotlab:get-recent-shots',
    'shotlab:start-session',
    'shotlab:close-session',
    'shotlab:update-session',
    'shotlab:list-sessions',
  ]) {
    assert.ok(mainJs.includes(`'${channel}'`), `Missing IPC handler ${channel} in main.js`);
    assert.ok(preload.includes(`'${channel}'`), `Missing preload invoke ${channel} in preload.js`);
  }
});
