import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const derive = promisify(scrypt);
const privateDir = process.env.MORI_PRIVATE_DIR || join(homedir(), '.moriwebsite-private');
const read = file => readFile(join(privateDir, file), 'utf8');
const attempts = new Map();
const cooldown = 15 * 60 * 1000;

// Single-process local preview. Never use a browser-supplied Forwarded header as identity.
export async function caseAccess(req, res, next) {
  if (req.url !== '/api/case-access') return next();
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  function send(status, data = {}) {
    res.writeHead(status);
    res.end(JSON.stringify(data));
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return send(405);
  }
  const origin = req.headers.origin;
  const host = req.headers.host;
  if (!host || (origin !== 'https://' + host && origin !== 'http://' + host)
      || (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin')) {
    return send(403);
  }
  if (req.headers['content-type']?.split(';')[0] !== 'application/json') return send(415);
  let password;
  try {
    let body = '';
    for await (const chunk of req) {
      if (body.length + chunk.length > 256) return send(413);
      body += chunk;
    }
    password = JSON.parse(body).password;
  } catch { return send(400); }
  if (typeof password !== 'string' || !/^\d{4}$/.test(password)) return send(400);

  const peer = req.socket.remoteAddress;
  const now = Date.now();
  for (const [key, state] of attempts) {
    if (state.until <= now) attempts.delete(key);
  }
  const state = attempts.get(peer) || { count: 0, until: now + cooldown };
  if (state.count >= 5) {
    res.setHeader('Retry-After', String(Math.ceil((state.until - now) / 1000)));
    return send(429);
  }
  state.count++;
  attempts.set(peer, state);
  try {
    const { salt, hash } = JSON.parse(await read('access.json'));
    const expected = Buffer.from(hash, 'hex');
    const key = await derive(password, Buffer.from(salt, 'hex'), 32, { N: 32768, maxmem: 64 * 1024 * 1024 });
    if (!timingSafeEqual(expected, key)) return send(401);
    const [heading, brief, prose] = await Promise.all(['heading.html', 'brief.html', 'prose.html'].map(read));
    attempts.delete(peer);
    return send(200, { heading, brief, prose });
  } catch {
    state.count--;
    return send(503);
  }
}
