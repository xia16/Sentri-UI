// Finds a Playwright that is on this computer already: SENTRI_PLAYWRIGHT (path to the package), one that npx left, or the repository's own after `npm i`. On a Mac it also finds the small Chrome. Nothing is installed.
const fs = require('fs'), path = require('path'), os = require('os'), home = os.homedir();
const npx = path.join(home, '.npm/_npx'), found = (fs.existsSync(npx) ? fs.readdirSync(npx) : []).map((d) => path.join(npx, d, 'node_modules/playwright')).filter((p) => fs.existsSync(p));
const pw = require(process.env.SENTRI_PLAYWRIGHT || found[0] || 'playwright'), cache = path.join(home, 'Library/Caches/ms-playwright');
const shell = (fs.existsSync(cache) ? fs.readdirSync(cache) : []).filter((d) => d.startsWith('chromium_headless_shell')).sort().reverse().map((d) => path.join(cache, d, 'chrome-headless-shell-mac-arm64/chrome-headless-shell')).find((p) => fs.existsSync(p));
const launch = pw.chromium.launch.bind(pw.chromium); if (shell) pw.chromium.launch = (o = {}) => launch({ executablePath: shell, ...o }); module.exports = pw;
