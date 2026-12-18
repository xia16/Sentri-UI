// round 8 + the one screen: the console's Farm view runs the joined flow; a page with only the console, opening on Home
const fs = require('fs');
const c = JSON.parse(fs.readFileSync('pub9/canvas.json', 'utf8'));
const noPage = Object.entries(c.boards).filter(([k, v]) => !v.page).map(([k]) => k); if (noPage.length) throw new Error('boards with no page: ' + noPage.join(' '));
if (!c.pages.some((p) => p.id === 'try')) c.pages.splice(1, 0, { id: 'try', name: 'Try it: one screen' });
c.boards['OneScreen.dc.html'] = { x: 0, y: 0, w: 1440, h: 900, page: 'try', is_interactive: true, title: 'The console on its own, opening on Home: Farm view, then Edit layout in its top bar, runs the whole joined flow (rooms, lanes, pens, parts in 3D). Only this board is on this page' };
if (c.order.indexOf('OneScreen.dc.html') < 0) c.order.push('OneScreen.dc.html');
c.notes['try-how'] = { x: 1520, y: 0, w: 360, page: 'try', text: 'Home › Farm view › Edit layout (top bar). Click a room to open it, Add lane, then Add pens; click a lane\u2019s pens and Edit these pens to drag parts in. Done saves and brings the chat back.' };
const n = c.notes['flow-plan'], k = 'Round 8:';
if (n.text.indexOf('in the console\u2019s own Farm view') < 0) n.text = n.text.replace(k, 'Round 8 (also in the console\u2019s own Farm view, page Try it: one screen; Edit layout moved to its top bar and takes the full width while open):');
fs.writeFileSync('pub10/canvas.json', JSON.stringify(c, null, 1));
fs.copyFileSync('next/ActLayout3JS.dc.html', 'pub10/ActLayout3JS.dc.html');
let m = fs.readFileSync('pub10/Main.dc.html', 'utf8');
const rep = (a, b) => { const x = m.split(a).length - 1; if (x !== 1) throw new Error('Main found ' + x + 'x: ' + a.slice(0, 60)); m = m.replace(a, b); };
rep(`<dc-import name="ActLayout3JS" start="{{actStart}}" hint-size="100%,900px"></dc-import>`, `<dc-import name="ActLayout3JS" start="{{actStart}}" on-wide="{{layoutWide}}" hint-size="100%,900px"></dc-import>`);
rep(`      hideChat: () => set({ chatHidden: true }),`, `      hideChat: () => set({ chatHidden: true }),
      // Edit layout takes the whole width while it is open; Done puts the chat back as it was
      layoutWide: (on) => { const c = this.state || {}; if (on && !c.layoutWide) set({ layoutWide: true, chatWas: !!c.chatHidden, chatHidden: true }); else if (!on && c.layoutWide) set({ layoutWide: false, chatHidden: !!c.chatWas }); },`);
fs.writeFileSync('pub10/Main.dc.html', m);
fs.writeFileSync('pub10/OneScreen.dc.html', `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>The console, one screen from Home</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<style>body{margin:0}</style>
</helmet>
<div style="width: 1440px; height: 900px; position: relative; overflow: hidden">
  <dc-import name="Main" start="brief" hint-size="1440px,900px"></dc-import>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":1440,"height":900}}'>
class Component extends DCLogic {
  renderVals() { return {}; }
}
</script>
</body>
</html>
`);
console.log('staged', fs.readdirSync('pub10').join(' '), c.pages.map((p) => p.id).join(','), n.text.indexOf('Try it') >= 0);
