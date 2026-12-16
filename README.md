# Golden data tools
Need: Node 20+ and a clone of the website repo `Natiq` (read only; nothing in it is changed).

Regenerate the golden test data (needs the Arabic export, which is NOT committed):
    node tools/golden/make_golden.mjs --site <path to Natiq repo> --samples <natiq-samples.json> --out tests/golden

JavaScript baseline accuracy:
    node tools/golden/baseline_accuracy.mjs --site <path to Natiq repo> --samples <natiq-samples.json> --lang ar --out docs/baseline_js_ar.json

The scripts copy `public/sign.js` and `public/recog.js` to a temporary folder, replace only their first (browser import) line, and run them in Node.
Output is deterministic: running twice gives identical files.
