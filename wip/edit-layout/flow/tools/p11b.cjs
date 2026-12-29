// Main's Farm view opens on View (only lay* boards set up a flow state); Edit layout asks Main for the full width, Done gives the chat back
const fs = require('fs'); const D = process.argv[2];
const ed = (file, pairs) => { const f = D + '/' + file; let s = fs.readFileSync(f, 'utf8'); pairs.forEach(([a, b]) => { const k = s.split(a).length - 1; if (k !== 1) throw new Error(file + ' found ' + k + 'x: ' + a.slice(0, 70)); s = s.replace(a, b); }); fs.writeFileSync(f, s); };
ed('ActLayout3JS.dc.html', [
  [`    if (this.FLOWMODE) { if (start === 'laypaths') this.pathWant = true;`, `    if (this.FLOWMODE && /^lay/.test(start)) { if (start === 'laypaths') this.pathWant = true;`],
  [`      if (this.FLOWMODE) this.FL = this.flNew();`, `      if (this.FLOWMODE) this.FL = this.flNew();
      // the console gives Edit layout the whole width (the chat steps aside until Done)
      if (this.props.onWide) this.props.onWide(true);`],
  [`      if (u.view === 'room') this.pigsEnter(u.roomId);
    }
    this.afterVm();`, `      if (u.view === 'room') this.pigsEnter(u.roomId);
      if (this.props.onWide) this.props.onWide(false);
    }
    this.afterVm();`]
]);
if (fs.existsSync(D + '/Main.dc.html')) ed('Main.dc.html', [
  [`<dc-import name="ActLayout3JS" start="{{actStart}}" hint-size="100%,900px"></dc-import>`, `<dc-import name="ActLayout3JS" start="{{actStart}}" on-wide="{{layoutWide}}" hint-size="100%,900px"></dc-import>`],
  [`      hideChat: () => set({ chatHidden: true }),`, `      hideChat: () => set({ chatHidden: true }),
      // Edit layout takes the whole width while it is open; Done puts the chat back as it was
      layoutWide: (on) => { const c = this.state || {}; if (on && !c.layoutWide) set({ layoutWide: true, chatWas: !!c.chatHidden, chatHidden: true }); else if (!on && c.layoutWide) set({ layoutWide: false, chatHidden: !!c.chatWas }); },`]
]);
console.log('ok');
