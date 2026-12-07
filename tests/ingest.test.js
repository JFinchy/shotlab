'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { checkIngestHeaders, parseIngestBody, ingestBallSpeed, MAX_INGEST_BYTES } = require('../ingest');
const engine = require('../engine');

const JSON_HEADERS = { 'content-type': 'application/json' };

const SHOTLAB_SHOT = {
  ts: '2026-12-07T18:30:12.345Z',
  ball: { speed: 120.4, vla: 16.2, hla: -1.1, spin: 6400, spin_axis: 3.5, carry: 164 },
  club_data: { speed: 87.9, path: 2.1, aoa: -4.0, face: 0.6 },
  club: '7I',
  source: 'my-connector',
};

const OPENCONNECT_SHOT = {
  DeviceID: 'Any LM',
  ShotNumber: 12,
  APIversion: '1',
  BallData: { Speed: 148.2, SpinAxis: -4.1, TotalSpin: 2650, HLA: 0.8, VLA: 12.1, CarryDistance: 0 },
  ClubData: { Speed: 101.3, AngleOfAttack: 2.4, FaceToTarget: 0.2, Path: -1.0 },
  ShotDataOptions: { ContainsBallData: true, ContainsClubData: true },
};

test('ingest headers: JSON from a local tool is accepted', () => {
  assert.deepEqual(checkIngestHeaders(JSON_HEADERS), { ok: true });
  assert.equal(checkIngestHeaders({ 'content-type': 'application/json; charset=utf-8' }).ok, true);
});

test('ingest headers: a web page (Origin header) can never inject shots', () => {
  const r = checkIngestHeaders({ ...JSON_HEADERS, origin: 'http://127.0.0.1:8766' });
  assert.equal(r.ok, false);
  assert.equal(r.status, 403);
});

test('ingest headers: wrong content type and oversized bodies are refused before reading', () => {
  assert.equal(checkIngestHeaders({ 'content-type': 'text/plain' }).status, 415);
  assert.equal(checkIngestHeaders({}).status, 415);
  assert.equal(checkIngestHeaders({ ...JSON_HEADERS, 'content-length': String(MAX_INGEST_BYTES + 1) }).status, 413);
});

test('ingest body: ShotLab shot v1 is accepted and analyzable', () => {
  const r = parseIngestBody(JSON.stringify(SHOTLAB_SHOT));
  assert.equal(r.ok, true);
  assert.equal(r.heartbeat, false);
  assert.equal(r.shot.source, 'my-connector');
  assert.equal(ingestBallSpeed(r.shot), 120.4);
  const norm = engine.analyzeShot(r.shot, {});
  assert.equal(norm.metrics.ballSpeed, 120.4);
  assert.equal(norm.metrics.clubSpeed, 87.9);
  assert.equal(norm.metrics.path, 2.1);
  assert.equal(norm.reportedClub, '7I');
});

test('ingest body: GSPro OpenConnect v1 is accepted and analyzable', () => {
  const r = parseIngestBody(JSON.stringify(OPENCONNECT_SHOT));
  assert.equal(r.ok, true);
  assert.equal(r.shot.source, 'ingest');
  const norm = engine.analyzeShot(r.shot, {});
  assert.equal(norm.metrics.ballSpeed, 148.2);
  assert.equal(norm.metrics.carry, null, 'a 0 carry placeholder is not a real carry');
  assert.equal(norm.metrics.aoa, 2.4);
});

test('ingest body: OpenConnect heartbeats are acknowledged but are not shots', () => {
  const hb = parseIngestBody(JSON.stringify({ ShotDataOptions: { IsHeartBeat: true, ContainsBallData: false } }));
  assert.deepEqual(hb, { ok: true, shot: null, heartbeat: true });
});

test('ingest body: invalid documents get a 4xx with a reason', () => {
  const bad = [
    ['', 400],
    ['not json', 400],
    ['[1,2]', 400],
    [JSON.stringify({ club: '7I' }), 400],
    [JSON.stringify({ ball: { speed: 0 } }), 400],
    [JSON.stringify({ ball: { speed: 'fast' } }), 400],
    [JSON.stringify({ ball: { speed: 100 }, ts: 42 }), 400],
    [JSON.stringify({ ball: { speed: 100 }, ts: 'x'.repeat(65) }), 400],
    [JSON.stringify({ ball: { speed: 100 }, club_data: 'none' }), 400],
    [JSON.stringify({ ball: { speed: 100 }, pad: 'x'.repeat(MAX_INGEST_BYTES) }), 413],
  ];
  for (const [body, status] of bad) {
    const r = parseIngestBody(body);
    assert.equal(r.ok, false, `should refuse: ${body.slice(0, 40)}`);
    assert.equal(r.status, status, `status for: ${body.slice(0, 40)}`);
    assert.ok(r.error);
  }
});

test('ingest body: a pushed shot cannot pass itself off as demo or manual data', () => {
  for (const source of ['demo', 'Manual', '  ']) {
    const r = parseIngestBody(JSON.stringify({ ball: { speed: 100 }, source, simulated: true, demo: true }));
    assert.equal(r.shot.source, 'ingest');
    assert.equal('simulated' in r.shot, false);
    assert.equal('demo' in r.shot, false);
  }
  const long = parseIngestBody(JSON.stringify({ ball: { speed: 100 }, source: 'y'.repeat(100) }));
  assert.equal(long.shot.source.length, 40);
});

test('main.js routes pushed shots and bridge shots through one path, on loopback only', () => {
  const mainSrc = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
  assert.ok(mainSrc.includes("pathname === '/api/ingest/shot'"), 'ShotLab server must expose POST /api/ingest/shot');
  assert.match(mainSrc, /evt === 'shot'\) \{\s*routeIncomingShot\(doc\);/, 'bridge SSE shots must use routeIncomingShot');
  assert.match(mainSrc, /const \{ route, result \} = routeIncomingShot\(parsed\.shot\)/, 'pushed shots must use routeIncomingShot');
  assert.ok(mainSrc.includes("obsServer.listen(runtime.settings.obsPort, '127.0.0.1'"), 'server must bind loopback only');
});

test('ingest spec doc exists and documents the endpoint and both formats', () => {
  const doc = fs.readFileSync(path.join(__dirname, '..', 'docs', 'SHOT_INGEST.md'), 'utf8');
  for (const needle of ['/api/ingest/shot', 'club_data', 'BallData', 'Origin', 'source']) {
    assert.ok(doc.includes(needle), `SHOT_INGEST.md must document ${needle}`);
  }
});
