# Report: Phase 1, Step 2 - recognition specification and golden data

1. **Added:** recognition spec; golden-data generator; JS baseline tool; committed golden data (`tests/golden/golden.json` 2.1 MB, `fixture_signs.json` 0.9 MB); baseline results.
2. **Changed:** `.gitignore` (adds `data/`, `*.zip`), `docs/CHANGELOG.md`. No application code changed.
3. **How it works:** the generator copies the website's `sign.js`/`recog.js` to a temp folder (first import line replaced), runs them in Node, feeds them test inputs and records the outputs. Inputs include real hand shapes from your export turned back into MediaPipe-like results, and 12 synthetic frame streams (steady holds, switching, thumb gesture, flicker, two hands, noise, strict/loose gate, moving hand with rest, moving hand leaving, irregular timing, tiny movement).
4. **Files created:** docs/RECOGNITION_SPEC.md, docs/baseline_js_ar.json, docs/reports/step-02.md, tools/golden/{site_loader.mjs, make_golden.mjs, baseline_accuracy.mjs, README.md}, tests/golden/{golden.json, fixture_signs.json}.
5. **Modified:** .gitignore, docs/CHANGELOG.md.
6. **Storage changes:** none. 7. **Dependencies:** none (Node only, for the tools; not part of the app).
8. **Tests:** generator runs and is deterministic (two runs give identical hashes). Streams produce sensible events: still signs fire after 5 steady frames, thumb frames are ignored, moving streams reach `signing`/`thinking` and one fires a moving sign. Baseline: still 612/620, moving 34/35.
9. **Verified vs assumed:** the spec was written by reading the code and then checked indirectly by the golden run; the C++ port does not exist yet, so nothing is compared yet. Synthetic streams are not real camera data. No stream reaches the `unsure` status.
10. **Findings from the data:** export has 47 signs (32 Arabic still, 5 Arabic moving, plus 10 English leftovers incl. 'hello'); moving signs have only 17-45 clips (website recommends 30+; "يساعد" has 17, "hello" 10); several letters have 300-900 clips (only 70 are used). Weakest Arabic letters in the baseline: ل (15/20, confused with ص and ض), ذ (18/20), ف (19/20); moving: "اسمك ايه" (7/8, confused with "عامل ايه").
11. **Docs changed:** new spec/report/changelog entry. 12. **Manual steps:** copy the files into the repo and commit.
