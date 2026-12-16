// Generates "golden" test data from the website's REAL recognition code. The C++ port must reproduce it.
// usage: node make_golden.mjs --site <Natiq repo> --samples <natiq-samples.json> [--out tests/golden]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { loadSite, installGlobals } from './site_loader.mjs';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const SITE = arg('site'), SAMPLES = arg('samples'), OUT = arg('out', 'tests/golden');
if (!SITE || !SAMPLES) { console.error('usage: node make_golden.mjs --site <Natiq repo> --samples <natiq-samples.json> [--out dir]'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });

// ---- deterministic random numbers (so the output is identical on every run)
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const R = rng(20261216);
const gauss = () => Math.sqrt(-2 * Math.log(R() + 1e-12)) * Math.cos(2 * Math.PI * R());
const r6 = x => Math.round(x * 1e6) / 1e6;

const site = loadSite(SITE);
const all = JSON.parse(fs.readFileSync(SAMPLES, 'utf8')).signs;
const exportSha = crypto.createHash('sha256').update(fs.readFileSync(SAMPLES)).digest('hex');
const isStill = t => ['letter', 'number', 'still'].includes(t);

// ---- fixture = small subset of the real data that is committed to the repository
const fixture = {}, heldStill = [], heldMoving = [];
const evenPick = (a, k) => a.length <= k ? a : Array.from({ length: k }, (_, i) => a[Math.floor(i * a.length / k)]);
for (const [name, s] of Object.entries(all)) {
  const st = isStill(s.type);
  const valid = s.clips.map((c, i) => [c, i]).filter(([c]) => st ? c.length === 336 : c.length === 1344);
  const held = valid.filter(([, i]) => i % (st ? 10 : 5) === (st ? 9 : 4));
  const rest = valid.filter(([, i]) => i % (st ? 10 : 5) !== (st ? 9 : 4));
  const heldSel = evenPick(held, st ? 4 : 3), dbSel = evenPick(rest, st ? 12 : 10);
  fixture[name] = { type: s.type, clips: dbSel.map(([c]) => c) };
  for (const [c] of heldSel) (st ? heldStill : heldMoving).push({ name, clip: c });
}
fs.writeFileSync(path.join(OUT, 'fixture_signs.json'), JSON.stringify({ signs: fixture }));

installGlobals({ signs: fixture, lang: 'ar' });
const S = await import(site.signUrl);

// ---- 1. sample selection (even spread, mirroring of still signs)
const selection = [];
for (const [stat, k, lens] of [[true, 70, [1, 2, 5, 24, 25, 26, 39, 40, 41, 69, 70, 71, 100, 137, 300, 920]], [false, 40, [1, 10, 39, 40, 41, 45, 100]]]) {
  for (const n of lens) {
    const clips = Array.from({ length: n }, (_, i) => { const c = new Array(stat ? 336 : 1344).fill(0); c[0] = i; return c; });
    const db = S.buildDB({ x: { type: stat ? 'still' : 'word', clips } }, k, stat);
    const picked = stat ? db.filter((_, i) => i % 2 === 0).map(e => e.x[0]) : db.map(e => e.x[0]);
    selection.push({ still: stat, k, clips: n, picked, dbSize: db.length });
  }
}
const resampleIdx = [];
for (let n = 2; n <= 80; n++) resampleIdx.push({ frames: n, picked: S.resample(Array.from({ length: n }, (_, i) => [i])) });

// ---- 2. reconstructing MediaPipe-like results from real hand shapes (so feature tests use realistic poses)
const handBlock = (clip, h) => { const o = h * 168, pts = []; let nz = 0; for (let k = 0; k < 21; k++) { const p = { x: clip[o + k * 3], y: clip[o + k * 3 + 1], z: clip[o + k * 3 + 2] }; nz += Math.abs(p.x) + Math.abs(p.y) + Math.abs(p.z); pts.push(p); } return nz > 0.5 ? pts : null; };
const shapeOf = clip => { for (const h of [1, 0]) { const b = handBlock(clip, h); if (b) return { hand: h, pts: b }; } return null; };
const mkHand = (pts, hand, cx, cy, scaleImg = 0.18, scaleWorld = 0.085) => ({
  l: pts.map(p => ({ x: r6(cx + p.x * scaleImg), y: r6(cy + p.y * scaleImg), z: r6(p.z * 0.1) })),
  w: pts.map(p => ({ x: r6(p.x * scaleWorld), y: r6(p.y * scaleWorld), z: r6(p.z * scaleWorld) })),
  label: hand === 0 ? 'Left' : 'Right'
});
const result = (hands, gesture = null) => ({
  landmarks: hands.map(h => h.l), worldLandmarks: hands.map(h => h.w),
  handedness: hands.map(h => [{ categoryName: h.label, score: 0.95 }]),
  gestures: hands.length ? [[{ categoryName: gesture?.name ?? 'None', score: gesture?.score ?? 0.9 }]] : []
});
const stillPool = heldStill.filter(e => shapeOf(e.clip));
const pick = n => stillPool.filter(e => e.name === n)[0] ?? stillPool[0];

// ---- 3. feature extraction cases
const featureCases = [];
const addFeat = (note, r) => featureCases.push({ note, result: r, frameVec: S.frameVec(r), staticVec: S.staticVec(r) });
for (let i = 0; i < 24; i++) {
  const e = stillPool[Math.floor(R() * stillPool.length)], sh = shapeOf(e.clip);
  addFeat(`single hand ${e.name}`, result([mkHand(sh.pts, sh.hand, 0.3 + R() * 0.4, 0.3 + R() * 0.4)]));
}
for (let i = 0; i < 6; i++) {
  const a = shapeOf(stillPool[Math.floor(R() * stillPool.length)].clip), b = shapeOf(stillPool[Math.floor(R() * stillPool.length)].clip);
  addFeat('two hands', result([mkHand(a.pts, 0, 0.3, 0.5), mkHand(b.pts, 1, 0.7, 0.5)]));
}
{ const e = stillPool[0], sh = shapeOf(e.clip), r = result([mkHand(sh.pts, sh.hand, 0.5, 0.5)]); delete r.worldLandmarks; addFeat('no worldLandmarks (falls back to image landmarks)', r); }
{ const e = stillPool[1], sh = shapeOf(e.clip), r = result([mkHand(sh.pts, sh.hand, 0.5, 0.5)]); delete r.handedness; addFeat('no handedness (treated as right)', r); }
{ const p = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.5, z: 0 })); addFeat('degenerate hand, all points equal', result([{ l: p, w: p.map(q => ({ ...q })), label: 'Right' }])); }
addFeat('no hands', result([]));
const vecs = featureCases.map(c => c.frameVec);
const motionCases = [];
for (let i = 0; i < 40; i++) { const a = vecs[Math.floor(R() * vecs.length)], b = vecs[Math.floor(R() * vecs.length)]; motionCases.push({ a, b, expected: S.motion(a, b) }); }

// ---- 4. matching (Euclidean for still, DTW for moving) against the fixture database
const sdb = S.buildDB(fixture, 70, true), cdb = S.buildDB(fixture, 40, false);
const classifyStill = [], classifyDtw = [];
const noisy = (v, sd) => v.map(x => Math.round((x + gauss() * sd) * 100) / 100);
heldStill.forEach((q, i) => {
  classifyStill.push({ truth: q.name, query: q.clip, expected: S.classify(Float32Array.from(q.clip), sdb) });
  if (i % 2 === 0) { const nq = noisy(q.clip, 0.05); classifyStill.push({ truth: q.name, query: nq, expected: S.classify(Float32Array.from(nq), sdb) }); }
});
classifyStill.push({ truth: null, query: new Array(336).fill(0), expected: S.classify(new Float32Array(336), sdb) });
heldMoving.forEach(q => classifyDtw.push({ truth: q.name, query: q.clip, expected: S.classify(S.resample(frames112(q.clip)), cdb, 'dtw') }));
function frames112(c) { return Array.from({ length: 12 }, (_, i) => c.slice(i * 112, i * 112 + 112)); }
// old 88-number clips mixed with new 112-number clips
const oldDb = [...cdb];
for (let i = 0; i < 6; i++) oldDb.push({ name: 'old-format-' + (i % 2), x: Float32Array.from(Array.from({ length: 12 * 88 }, () => Math.round(gauss() * 100) / 100)) });
const mixedDb = oldDb.filter(e => e.name.startsWith('old') || e.name === cdb[0].name).map(e => ({ name: e.name, x: Array.from(e.x) }));
const mixed = [];
for (const n of [1056, 1344, 1056, 1344]) { const q = Array.from({ length: n }, () => Math.round(gauss() * 100) / 100); mixed.push({ query: q, expected: S.classify(q, mixedDb.map(e => ({ name: e.name, x: Float32Array.from(e.x) })), 'dtw') }); }

// ---- 5. whole pipeline: stream of MediaPipe-like results -> fired signs / status messages (recog.js)
const stillNames = ['ar:ه', 'ar:ل', 'ar:ق', 'ar:موافق', 'ar:ط', 'ar:ر'].filter(n => stillPool.some(e => e.name === n));
const hold = (name, hand = null) => { const e = pick(name), sh = shapeOf(e.clip); return { pts: sh.pts, hand: hand ?? sh.hand }; };
const streams = [];
function build(note, gate, make) {
  const frames = []; let t = 1000;
  const push = (res, dt = 33) => { t += dt; frames.push({ t, result: res }); };
  make(push);
  streams.push({ note, gate, lang: 'ar', frames });
}
const steady = (push, shp, n, cx = 0.5, cy = 0.5, g = null) => { for (let i = 0; i < n; i++) push(result([mkHand(shp.pts, shp.hand, cx + (R() - 0.5) * 0.002, cy + (R() - 0.5) * 0.002)], g)); };
const away = (push, n) => { for (let i = 0; i < n; i++) push(result([])); };
const [A, B, C] = [hold(stillNames[0]), hold(stillNames[1]), hold(stillNames[2])];
build('hold A, leave, hold B, leave', null, push => { steady(push, A, 25); away(push, 12); steady(push, B, 25); away(push, 15); });
build('A then B without leaving', null, push => { steady(push, A, 20); steady(push, B, 20); away(push, 10); });
build('thumb gesture in the middle of a hold', null, push => { steady(push, A, 10); steady(push, A, 10, 0.5, 0.5, { name: 'Thumb_Up', score: 0.9 }); steady(push, A, 15); steady(push, A, 6, 0.5, 0.5, { name: 'Thumb_Down', score: 0.5 }); away(push, 10); });
build('flicker between shapes every frame', null, push => { for (let i = 0; i < 30; i++) steady(push, [A, B, C][i % 3], 1); away(push, 10); });
build('two hands', null, push => { const a = hold(stillNames[3], 0), b = hold(stillNames[1], 1); for (let i = 0; i < 25; i++) push(result([mkHand(a.pts, 0, 0.3, 0.5), mkHand(b.pts, 1, 0.7, 0.5)])); away(push, 12); });
build('random noise shapes', null, push => { for (let i = 0; i < 30; i++) { const pts = Array.from({ length: 21 }, () => ({ x: gauss(), y: gauss(), z: gauss() })); pts[0] = { x: 0, y: 0, z: 0 }; push(result([mkHand(pts, 1, 0.5, 0.5)])); } away(push, 10); });
build('strict gate 0.8', '0.8', push => { steady(push, A, 25); away(push, 12); });
build('loose gate 10', '10', push => { steady(push, A, 25); away(push, 12); });
const sweep = (push, a, b, n, from, to, jitter = 0) => { for (let i = 0; i < n; i++) { const u = i / (n - 1), pts = a.pts.map((p, k) => ({ x: p.x + (b.pts[k].x - p.x) * u, y: p.y + (b.pts[k].y - p.y) * u, z: p.z + (b.pts[k].z - p.z) * u })); push(result([mkHand(pts, a.hand, from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u)]), 33 + Math.round(jitter * (R() - 0.5))); } };
build('moving hand, then rest, then leave', null, push => { steady(push, A, 6, 0.3, 0.5); sweep(push, A, B, 24, [0.3, 0.5], [0.7, 0.4]); steady(push, B, 25, 0.7, 0.4); away(push, 20); });
build('moving hand leaves the picture (no rest)', null, push => { steady(push, A, 6, 0.3, 0.5); sweep(push, A, C, 18, [0.3, 0.5], [0.8, 0.2]); away(push, 25); });
build('two moves, irregular frame timing', null, push => { steady(push, B, 5, 0.4, 0.6); sweep(push, B, A, 20, [0.4, 0.6], [0.4, 0.2], 20); steady(push, A, 22, 0.4, 0.2); away(push, 16); steady(push, C, 4, 0.6, 0.6); sweep(push, C, B, 26, [0.6, 0.6], [0.2, 0.5], 24); steady(push, B, 24, 0.2, 0.5); away(push, 18); });
build('tiny movement only (below the path limit)', null, push => { steady(push, A, 6, 0.5, 0.5); sweep(push, A, A, 12, [0.5, 0.5], [0.51, 0.5]); steady(push, A, 22, 0.51, 0.5); away(push, 15); });

let n = 0;
for (const st of streams) {
  const events = installGlobals({ gate: st.gate, lang: 'ar', signs: fixture });
  await import(site.recogUrl + '?run=' + (++n));
  await new Promise(r => setTimeout(r, 0)); // recog.js loads its signs asynchronously
  for (const f of st.frames) { globalThis.__T = f.t; globalThis.onFrame(f.result); }
  st.expected = events;
}
const pipelineSummary = streams.map(s => ({ note: s.note, frames: s.frames.length, fired: s.expected.filter(e => e.k === 'fire').map(e => e.n), unsure: s.expected.filter(e => e.v === 'st.unsure').length }));

// ---- write
const meta = { generated: 'tools/golden/make_golden.mjs', exportSha256: exportSha, ...site.meta, counts: { sdb: sdb.length, cdb: cdb.length } };
const w = (f, o) => fs.writeFileSync(path.join(OUT, f), JSON.stringify(o));
w('golden.json', { meta, selection, resampleIdx, featureCases, motionCases, classifyStill, classifyDtw, mixed: { db: mixedDb, cases: mixed }, streams });
console.log(JSON.stringify({ meta, selectionCases: selection.length, featureCases: featureCases.length, classifyStill: classifyStill.length, classifyDtw: classifyDtw.length, streams: pipelineSummary }, null, 1));
