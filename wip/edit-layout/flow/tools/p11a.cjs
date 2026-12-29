// the console's own Farm view (Main's tabs) uses the joined Edit layout flow; entering Edit layout from View starts it fresh
const fs = require('fs'); const f = process.argv[2] + '/ActLayout3JS.dc.html'; let s = fs.readFileSync(f, 'utf8');
const rep = (a, b) => { const k = s.split(a).length - 1; if (k !== 1) throw new Error('found ' + k + 'x: ' + a.slice(0, 70)); s = s.replace(a, b); };
rep(`    this.FLOWMODE = /^lay/.test(start); this.FL = null; this.flEl = null; this.flTh = null;`,
    `    // the joined Edit layout flow: its own lay* boards, and the console's Farm view (Main opens it on view, viewroom or a task)
    this.FLOWMODE = /^lay/.test(start) || /^(view|viewroom|task:)/.test(start); this.FL = null; this.flEl = null; this.flTh = null;`);
rep(`      this.put(Object.assign(this.viewClear(), { vm: 'edit', moreOpen: false, toast: null }));`,
    `      this.put(Object.assign(this.viewClear(), { vm: 'edit', moreOpen: false, toast: null }));
      if (this.FLOWMODE) this.FL = this.flNew();`);
fs.writeFileSync(f, s); console.log('ok');
