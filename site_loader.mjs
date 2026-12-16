// Loads the website's REAL recognition code (public/sign.js and public/recog.js) in Node without changing
// the website repository. Only the first line of each file (browser imports) is replaced in a temporary copy.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { execSync } from 'node:child_process';

const sha = s => crypto.createHash('sha256').update(s).digest('hex');

export function loadSite(siteDir) {
  const read = f => fs.readFileSync(path.join(siteDir, f), 'utf8');
  const signSrc = read('public/sign.js');
  const recogSrc = read('public/recog.js');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'natiq-golden-'));

  const sl = signSrc.split('\n');
  if (!sl[0].startsWith('import {GestureRecognizer')) throw new Error('sign.js line 1 changed: loader must be updated');
  sl[0] = "const GestureRecognizer=null,FilesetResolver=null,DrawingUtils=null,WASM='',MODEL='';";
  const signPath = path.join(tmp, 'sign.mjs');
  fs.writeFileSync(signPath, sl.join('\n'));

  const rl = recogSrc.split('\n');
  if (!rl[0].startsWith('import {Recorder')) throw new Error('recog.js line 1 changed: loader must be updated');
  rl[0] = rl[0].replace("'./sign.js'", JSON.stringify(pathToFileURL(signPath).href));
  const recogPath = path.join(tmp, 'recog.mjs');
  fs.writeFileSync(recogPath, rl.join('\n'));

  let commit = 'unknown';
  try { commit = execSync('git rev-parse --short HEAD', { cwd: siteDir }).toString().trim(); } catch {}
  return {
    signUrl: pathToFileURL(signPath).href,
    recogUrl: pathToFileURL(recogPath).href,
    meta: { siteCommit: commit, signJsSha256: sha(signSrc), recogJsSha256: sha(recogSrc), node: process.version }
  };
}

// Browser globals that sign.js / recog.js touch.
export function installGlobals({ gate = null, lang = 'ar', signs = {} } = {}) {
  const events = [];
  globalThis.__T = 0;
  Object.defineProperty(globalThis, 'performance', { value: { now: () => globalThis.__T }, configurable: true, writable: true });
  globalThis.localStorage = { getItem: k => (k === 'gate' ? gate : null) };
  globalThis.window = globalThis;
  const el = id => ({
    set textContent(v) { if (id === '#status') events.push({ k: 'say', t: globalThis.__T, v }); },
    get textContent() { return ''; },
    classList: { remove() {}, add() {} }, offsetWidth: 0
  });
  globalThis.document = { querySelector: id => el(id) };
  globalThis.L = {
    lang,
    loadSigns: async () => signs,
    signLang: k => (String(k).startsWith('ar:') ? 'ar' : 'en'),
    signName: k => String(k).replace(/^ar:/, ''),
    t: k => k // status messages are logged as keys, not translated text
  };
  globalThis.onSignRecognized = (n, kind) => events.push({ k: 'fire', t: globalThis.__T, n, kind });
  return events;
}
