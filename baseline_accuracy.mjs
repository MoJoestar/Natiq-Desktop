// Runs the website's own accuracy() on an export and saves the result as the JavaScript baseline.
// usage: node baseline_accuracy.mjs --site <Natiq repo> --samples <natiq-samples.json> --lang ar --out baseline.json
import fs from 'node:fs';
import { loadSite, installGlobals } from './site_loader.mjs';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const site = loadSite(arg('site'));
const lang = arg('lang', 'ar');
const all = JSON.parse(fs.readFileSync(arg('samples'), 'utf8')).signs;
const S = Object.fromEntries(Object.entries(all).filter(([k]) => (k.startsWith('ar:') ? 'ar' : 'en') === lang));
installGlobals({ signs: S, lang });
const mod = await import(site.signUrl);
const t0 = Date.now();
const res = await mod.accuracy(S);
const summary = res.map(r => {
  const per = Object.entries(r.per).map(([n, [ok, tot]]) => ({ sign: n, correct: ok, total: tot, accuracy: +(ok / tot).toFixed(3) }));
  const ok = per.reduce((a, p) => a + p.correct, 0), tot = per.reduce((a, p) => a + p.total, 0);
  return { family: r.stat ? 'still' : 'moving', correct: ok, total: tot, accuracy: +(ok / tot).toFixed(4), per, confusions: r.conf };
});
const out = { meta: { ...site.meta, lang, seconds: (Date.now() - t0) / 1000 }, summary };
fs.writeFileSync(arg('out', 'baseline.json'), JSON.stringify(out, null, 1));
for (const s of summary) console.log(s.family, `${s.correct}/${s.total}`, s.accuracy);
