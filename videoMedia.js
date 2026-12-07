/**
 * ShotLab — swing video file resolution for proxies (<sessions>/<date>/proxy/<name>) and reference clips.
 *
 * No Electron imports (unit-tested). Every lookup reduces client/bridge input to a basename (proxies) or
 * checks realpath containment inside a fixed set of roots (references), so nothing outside the Swings
 * folders can ever be served.
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { SESSION_DATE_RE, VIDEO_EXTS, safeVideoBasename, proxyNameForClip } = require('./replay');

const PROXY_SUBDIR = 'proxy';
const REF_KEY_RE = /^[a-z]{2,16}$/;
const MAX_REF_SEGMENTS = 6;

function realpathOrNull(p) {
  try {
    return fs.realpathSync(p);
  } catch {
    return null;
  }
}

function isInside(realBase, realTarget) {
  const rel = path.relative(realBase, realTarget);
  return Boolean(rel) && !rel.startsWith('..') && !path.isAbsolute(rel);
}

function isFile(p) {
  try {
    return fs.statSync(p).isFile();
  } catch {
    return false;
  }
}

/** <sessionsDir>/<date>/proxy/<basename> if it exists (and really lives there). */
function resolveProxyFile(sessionsDir, sessionDate, name) {
  if (!sessionsDir || typeof sessionDate !== 'string' || !SESSION_DATE_RE.test(sessionDate)) return null;
  const base = safeVideoBasename(name);
  if (!base) return null;
  const realBase = realpathOrNull(path.resolve(sessionsDir));
  if (!realBase) return null;
  const full = path.resolve(realBase, sessionDate, PROXY_SUBDIR, base);
  const real = realpathOrNull(full);
  if (!real || !isInside(realBase, real) || !isFile(real)) return null;
  // The resolved file must still be <date>/proxy/<base> (no symlink hop to another session/sub-folder).
  const rel = path.relative(realBase, real).split(path.sep);
  if (rel.length !== 3 || rel[0] !== sessionDate || rel[1] !== PROXY_SUBDIR) return null;
  return { fullPath: real, base, sessionDate };
}

function proxyMediaPath(sessionDate, base) {
  return `/media/${sessionDate}/${PROXY_SUBDIR}/${encodeURIComponent(base)}`;
}

/** Proxy for an original clip by naming convention (proxy/<same stem>.mp4), if on disk. */
function findProxyForClip(sessionsDir, sessionDate, clipName) {
  const name = proxyNameForClip(clipName);
  return name ? resolveProxyFile(sessionsDir, sessionDate, name) : null;
}

/**
 * Map an absolute reference-proxy path onto one of the allowed roots ({ pros, goto, sessions }).
 * Returns { key, segments, fullPath } or null.
 */
function resolveReferenceFile(refRoots, absPath) {
  if (!refRoots || typeof absPath !== 'string' || !absPath) return null;
  if (!VIDEO_EXTS.has(path.extname(absPath).toLowerCase())) return null;
  const real = realpathOrNull(path.resolve(absPath));
  if (!real || !isFile(real)) return null;
  for (const [key, root] of Object.entries(refRoots)) {
    if (!root || !REF_KEY_RE.test(key)) continue;
    const realRoot = realpathOrNull(path.resolve(root));
    if (!realRoot || !isInside(realRoot, real)) continue;
    const segments = path.relative(realRoot, real).split(path.sep);
    if (segments.length > MAX_REF_SEGMENTS) continue;
    return { key, segments, fullPath: real };
  }
  return null;
}

function referenceMediaPath(key, segments) {
  return `/refmedia/${key}/${segments.map((s) => encodeURIComponent(s)).join('/')}`;
}

/**
 * Resolve a `/refmedia/<key>/<seg>...` request to a file inside that root.
 * Returns { ok: true, fullPath, ext } or { ok: false, status }.
 */
function resolveRefMediaRequest(refRoots, pathname) {
  if (typeof pathname !== 'string' || !pathname.startsWith('/refmedia/')) return { ok: false, status: 400 };
  const raw = pathname.slice('/refmedia/'.length).split('/').filter(Boolean);
  if (raw.length < 2 || raw.length > MAX_REF_SEGMENTS + 1) return { ok: false, status: 400 };
  const parts = [];
  for (const r of raw) {
    let dec;
    try {
      dec = decodeURIComponent(r);
    } catch {
      return { ok: false, status: 400 };
    }
    if (!dec || dec === '.' || dec === '..' || dec.includes('/') || dec.includes('\\') || dec.includes('\0')) {
      return { ok: false, status: 403 };
    }
    parts.push(dec);
  }
  const [key, ...segments] = parts;
  if (!REF_KEY_RE.test(key) || !refRoots || !Object.hasOwn(refRoots, key) || !refRoots[key]) {
    return { ok: false, status: 403 };
  }
  const ext = path.extname(segments[segments.length - 1]).toLowerCase();
  if (!VIDEO_EXTS.has(ext)) return { ok: false, status: 403 };
  const realRoot = realpathOrNull(path.resolve(refRoots[key]));
  if (!realRoot) return { ok: false, status: 404 };
  const full = path.resolve(realRoot, ...segments);
  if (!isInside(realRoot, full)) return { ok: false, status: 403 };
  const real = realpathOrNull(full);
  if (!real) return { ok: false, status: 404 };
  if (!isInside(realRoot, real)) return { ok: false, status: 403 };
  if (!isFile(real)) return { ok: false, status: 404 };
  return { ok: true, fullPath: real, ext };
}

module.exports = {
  PROXY_SUBDIR,
  resolveProxyFile,
  proxyMediaPath,
  findProxyForClip,
  resolveReferenceFile,
  referenceMediaPath,
  resolveRefMediaRequest,
};

const STREAM_MIME = {
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.mkv': 'video/x-matroska',
  '.avi': 'video/x-msvideo',
};

/** Stream an already-validated video file with single-range support (used by /refmedia/). */
function streamVideoFile(req, res, fullPath) {
  const contentType = STREAM_MIME[path.extname(fullPath).toLowerCase()] || 'application/octet-stream';
  fs.stat(fullPath, (err, stat) => {
    if (err || !stat || !stat.isFile()) {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }
    const size = stat.size;
    let start = 0;
    let end = size - 1;
    let status = 200;
    const range = req.headers && req.headers.range;
    if (range && !String(range).includes(',')) {
      const m = /^bytes=(\d*)-(\d*)$/i.exec(String(range).trim());
      if (!m || (m[1] === '' && m[2] === '') || size === 0) {
        res.writeHead(416, { 'Content-Range': `bytes */${size}` });
        res.end();
        return;
      }
      if (m[1] === '') {
        start = Math.max(0, size - Number.parseInt(m[2], 10));
      } else {
        start = Number.parseInt(m[1], 10);
        end = m[2] ? Math.min(Number.parseInt(m[2], 10), size - 1) : size - 1;
      }
      if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= size || start > end) {
        res.writeHead(416, { 'Content-Range': `bytes */${size}` });
        res.end();
        return;
      }
      status = 206;
    }
    const headers = {
      'Accept-Ranges': 'bytes',
      'Content-Length': end - start + 1,
      'Content-Type': contentType,
      'Cache-Control': 'no-cache',
    };
    if (status === 206) headers['Content-Range'] = `bytes ${start}-${end}/${size}`;
    res.writeHead(status, headers);
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    const stream = fs.createReadStream(fullPath, { start, end });
    stream.on('error', () => res.destroy());
    res.on('close', () => {
      if (!stream.destroyed) stream.destroy();
    });
    stream.pipe(res);
  });
}

module.exports.streamVideoFile = streamVideoFile;
