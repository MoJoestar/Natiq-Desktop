# Recognition specification (derived from the website)

Source of truth: website repo `Natiq`, commit `9e8880c`: `public/sign.js` (sha256 `3be7b18d...`), `public/recog.js` (sha256 `313fc586...`), `lib/signs.mjs`.
The C++ port must reproduce this behaviour exactly. Nothing here is a redesign. If the website code changes, regenerate the golden data
(`tools/golden/make_golden.mjs`); the generator stores these hashes so drift is visible.

## 1. Input: one MediaPipe GestureRecognizer result per camera frame
Fields used (names as in the JavaScript API; the Python sidecar must send the same names):
- `landmarks[hand][21] {x,y,z}` normalized image coordinates
- `worldLandmarks[hand][21] {x,y,z}` metric 3D coordinates. If missing, `landmarks` is used instead.
- `handedness[hand][0].categoryName`: `"Left"` selects slot 0, anything else (including missing) selects slot 1 ("right").
- `gestures[0][0] {categoryName, score}`: only the first hand's top gesture is used (thumb exclusion).
Two hands that carry the same label write into the same slot; the later one wins.

## 2. Feature vectors (all arithmetic in double precision)
**frameVec -> 112 numbers** (used by the moving-sign recorder and moving signs). Per hand, `o = slot*44`, `w = landmarks[0]`:
- `s` = largest 2D distance from the wrist over all 21 points (`s = 1` if 0). `v[o+2k] = (x_k - w.x)/s`, `v[o+2k+1] = (y_k - w.y)/s` for k = 0..20 (42 numbers)
- `v[o+42] = 2*w.x`, `v[o+43] = 2*w.y` (wrist position = the hand's path)
- 3D part with `w3 = worldLandmarks[hand] or landmarks`, `W = w3[0]`, `Z` = largest 3D distance from `W` (1 if 0), `e = 88 + slot*12`, `T = [4,8,12,16,20]`:
  `v[e+j] = dist(w3[T[j]], W)/Z` for j = 0..4; `v[e+4+j] = dist(w3[T[j]], w3[T[j-1]])/Z` for j = 1..4 (so `e+4` stays 0);
  `L = dist(w3[9], W)` (1 if 0); `v[e+9..e+11] = (w3[9]-W)/L` (x,y,z).
- Hands that are absent leave their slot at 0.

**staticVec -> 336 numbers** (still signs). Per hand, `o = slot*168`, `w3` as above, `w = w3[0]`, `s` = largest 3D distance from `w` (1 if 0):
`v[o+3k..o+3k+2] = (p_k - w)/s` for k = 0..20 (63 numbers), then for the 15 points `IDX = [0,2,4,5,6,8,9,10,12,13,14,16,17,18,20]`, for every pair a<b (105 pairs, in order): `dist(w3[IDX[a]], w3[IDX[b]])/s`. Total 63+105 = 168 per hand.

(The comment "88 numbers" in sign.js is stale: frames have 112.)

## 3. Sign data
- Types: still = `letter`, `number`, `still`; moving = `word`, `command`. Language = name prefix `ar:` (Arabic) else English; the displayed name strips `ar:`.
- Still clip = 336 numbers. Moving clip = 12 frames x 112 = 1344 numbers (old clips 12 x 88 = 1056 are still accepted for moving signs).
- Stored values are rounded to 2 decimals. Database vectors are **32-bit floats** (`Float32Array`); live query vectors are doubles. The port must keep database vectors as `float` and compute in `double`.
- Export file `natiq-samples.json`: `{"signs": {"<name>": {"type": "...", "clips": [[...], ...]}}}`.

## 4. Building the matching database (`buildDB`, `publish`)
`even(list, k)`: if `len <= k` the whole list, else the elements at indices `floor(i*len/k)` for i = 0..k-1.
- Keep only valid clips (still: length 336; moving: length 1056 or 1344), apply `even` (k = **70** still, **40** moving), then:
  still signs add **two** entries per clip: the clip and its **mirror**; moving signs add one entry.
- Mirror (`flip`): swap the two hand slots (168 numbers each); within the slot copied into the *first* 63 numbers, negate every x (positions i < 63 with i % 3 == 0).
  (Exactly: `out[h*168+i] = in[(1-h)*168+i]`, negated when `i < 63 && i % 3 == 0`.)
- The live app uses only the signs of the selected language; still and moving signs go into two separate databases.

## 5. Matching (`classify`)
Distance: still = Euclidean over 336 numbers. Moving = DTW (below). For every database entry compute the distance, group by sign name, sort each group ascending;
**score(sign) = mean of its two smallest distances** (or its only distance). Sort signs by score ascending (stable). Result: `top` = first three `(name, score)`;
`conf = 1` if only one sign, else `max(0, 1 - best/second)`. (If `second == 0` JavaScript gives `NaN`; keep that behaviour.)

`resample(frames)`: the 12 frames at indices `round(i*(len-1)/11)`, concatenated.

**DTW** (`N = 12`): `sa = len(a)/12`, `sb = len(b)/12`, `d = min(sa, sb)`. For i, j in 0..11: if `|i-j| > 3` the cell is `1e9`; otherwise
`cost = sqrt(sum_{k<d} (a[i*sa+k] - b[j*sb+k])^2)` and `cell = cost + best`, where `best = 0` at (0,0), else the minimum of
`C[i-1][j-1]` (if i and j > 0), `C[i-1][j]` (if i > 0), `C[i][j-1]` (if j > 0), each missing option counting as `1e9`. Result = `C[11][11] / 12`.

`motion(a, b)`: for the wrist offsets 42 and 86: if the hand is present in both vectors (either wrist coordinate non-zero), `max` of `hypot(a[o]-b[o], a[o+1]-b[o+1]) / 2`; else 0.

## 6. Live behaviour (`recog.js`, called once per new camera frame with the time `now` in ms)
Constants: gate 2.5 (user setting), conf limit 0.12, still-steady 5 frames, movement limit 0.03, path limit 0.15, recorder start 0.012.

```
onFrame(r):
  thumb = gestures[0][0].score > 0.6 and its name contains "Thumb"     // applies even when the thumb-confirm option is off (KI-02)
  has   = hand count > 0 and not thumb
  fv = frameVec(r);  m = (has and prev) ? motion(prev, fv) : 0;  prev = has ? fv : none
  recorder.push(fv, has, now)
  if not has: hist = []; gone = gone or now; if now - gone > 300: locked = none; return
  gone = 0;  if still database empty: return
  if m > 0.03: hist = []; return
  q = classify(staticVec(r), stillDb)
  lab = (q.top[0].score <= gate and (q.conf >= 0.12 or only one sign)) ? q.top[0].name : none
  hist.push(lab); keep last 6
  if lab != locked and none of the last 3 entries equals locked: locked = none
  if lab and lab != locked and hist.length >= 5 and last 5 all == lab: locked = lab; FIRE(lab); recorder.cancel(now)
  else if recorder.state != 'rec' and not locked: status = lab ? "... name" : ready
```
FIRE(name): emits the sign (kind `letter` if its type is letter, else `word`) and the status `check-mark + name`.

Moving signs: `Recorder` (cb, status):
- states `ready`, `rec`, `wait`. `wait` lasts 300 ms after a recording or cancel, then returns to `ready`.
- `ready`: keeps the last 8 frames while a hand is present (cleared when absent). Recording starts when `motion(lastVec, vec) > 0.012` and at least 2 frames are buffered; the buffered frames become the start of the recording.
- `rec`: collects frames (only those with a hand). It ends when (a) no hand and `now - lastFrameTime > 400`, or (b) a hand is present, the recording is at least 500 ms long, the frames of the last 400 ms span at least 350 ms, and every such frame is "at rest" compared with the newest frame (mean absolute difference over the 84 shape numbers < 0.08 and both wrists moved < 0.1).
- At the end: status `think`; if at least 6 frames, call the callback, else status `ready`.
- Callback: needs a moving database; total path = sum of `motion` between consecutive frames, ignore if < 0.15; `r = classify(resample(frames), movingDb, dtw)`;
  FIRE if there are fewer than 2 moving signs or `conf >= 0.12`, else status `unsure`.

## 7. What the desktop app must supply
- One result per *new* camera frame, un-mirrored (the website's preview is only mirrored by CSS), about 640x480 at 30 fps, monotonic millisecond timestamps.
- The same model file (`gesture_recognizer.task`), 2 hands, video mode, same field names as in section 1.

## 8. Tests that pin this down
`tests/golden/golden.json` is produced by running the website's real functions; the C++ test compares: selection indices, resample indices, 34 feature cases
(frameVec and staticVec), 40 motion cases, 247 still-classification cases, 17 DTW cases + 4 mixed-length cases, and 12 full frame streams (fired signs and status
messages with their times). Known gap: no stream reaches the `unsure` status. Baseline accuracy of the JavaScript code on the Arabic export is in `docs/baseline_js_ar.json`
(still 612/620 = 98.7 %, moving 34/35 = 97.1 %; hold-out blocks come from the same sessions, so real-world accuracy will be lower).
