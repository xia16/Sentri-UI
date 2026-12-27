// Finds Playwright and its browser. Nothing is installed here.
// 1 SENTRI_PLAYWRIGHT (path to the package). 2 the repository's own: `npm install`, then `npx playwright install chromium`. 3 a copy that npx left on this computer, on a Mac with the small Chrome that lies beside it.
const fs = require('fs'), path = require('path'), os = require('os'), home = os.homedir(), ls = (d) => (fs.existsSync(d) ? fs.readdirSync(d) : []);
let own = process.env.SENTRI_PLAYWRIGHT; if (!own) try { own = require.resolve('playwright'); } catch {}
const npx = path.join(home, '.npm/_npx'), left = own ? '' : ls(npx).map((d) => path.join(npx, d, 'node_modules/playwright')).find((p) => fs.existsSync(p));
if (!own && !left) throw new Error('Playwright is missing. In the repository: npm install, then npx playwright install chromium');
const pw = require(own || left);
if (left) { const cache = path.join(home, 'Library/Caches/ms-playwright'), shell = ls(cache).filter((d) => d.startsWith('chromium_headless_shell')).sort().reverse().map((d) => path.join(cache, d, 'chrome-headless-shell-mac-arm64/chrome-headless-shell')).find((p) => fs.existsSync(p)); const launch = pw.chromium.launch.bind(pw.chromium); if (shell) pw.chromium.launch = (o = {}) => launch({ executablePath: shell, ...o }); }
module.exports = pw;
