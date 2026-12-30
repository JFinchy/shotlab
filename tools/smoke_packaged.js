/**
 * Launch a packaged ShotLab, push one shot into it and check it was saved in the user's profile.
 * Usage: node tools/smoke_packaged.js <path to the packaged executable>
 */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');

const exe = process.argv[2];
const port = 18000 + Math.floor(Math.random() * 1000);
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'shotlab-smoke-'));
const url = `http://127.0.0.1:${port}`;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  assert.ok(exe && fs.existsSync(exe), `no executable at ${exe}`);
  const args = [`--user-data-dir=${profile}`, ...(process.platform === 'linux' ? ['--no-sandbox'] : [])];
  const app = spawn(exe, args, {
    stdio: 'inherit',
    env: { ...process.env, SHOTLAB_OBS_PORT: String(port), SIMWATCH_PORT: String(port + 1000) },
  });
  try {
    let health = null;
    for (let i = 0; i < 60 && !health; i += 1) {
      await sleep(1000);
      health = await fetch(`${url}/api/health`).then((r) => r.json()).catch(() => null);
    }
    assert.equal(health?.app, 'shotlab', 'the app did not answer on its local port');

    const ts = new Date().toISOString();
    const res = await fetch(`${url}/api/ingest/shot`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ts, club: '7I', ball: { speed: 118, vla: 17, hla: 0, spin: 6500, spin_axis: 0, carry: 158, total: 164 } }),
    });
    assert.equal(res.status, 200, `shot refused: ${await res.text()}`);
    await sleep(1500);

    const { DatabaseSync } = require('node:sqlite');
    const dbPath = path.join(profile, 'data', 'swings.sqlite');
    assert.ok(fs.existsSync(dbPath), `no database at ${dbPath}`);
    const db = new DatabaseSync(dbPath, { readOnly: true });
    const rows = db.prepare('SELECT COUNT(*) AS n FROM shots WHERE ts = ?').get(ts);
    db.close();
    assert.equal(rows.n, 1, 'the shot was not saved');
    console.log(`OK: packaged ShotLab ${health.version} saved a shot in ${dbPath}`);
  } finally {
    app.kill();
    await sleep(1500);
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
