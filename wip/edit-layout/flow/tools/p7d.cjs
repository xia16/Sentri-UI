const fs = require('fs'); const N = process.argv[2];
let a = fs.readFileSync(N + '/ActLayout3JS.dc.html', 'utf8');
if (a.indexOf('"layempty","laysized",') < 0) { if (a.indexOf('"options":["layempty",') < 0) throw new Error('enum'); a = a.replace('"options":["layempty",', '"options":["layempty","laysized",'); }
fs.writeFileSync(N + '/ActLayout3JS.dc.html', a);
let s = fs.readFileSync(N + '/flow.ui.js', 'utf8');
const k = `    if (at === 'short') { this.op({ op: 'set_room_size', room: 'g2', w: 900, l: 2400 }); run('A', 'crate', 16); }`;
if (s.indexOf(k) < 0) throw new Error('short');
if (s.indexOf("at === 'sized'") < 0) s = s.replace(k, k + `
    // the same empty room, its size given (9 x 24 m): lanes stay inside its walls
    if (at === 'sized') this.op({ op: 'set_room_size', room: 'g2', w: 900, l: 2400 });`);
fs.writeFileSync(N + '/flow.ui.js', s);
const e = fs.readFileSync(N + '/W_lay_empty.dc.html', 'utf8');
if (e.indexOf('start="layempty"') < 0) throw new Error('board start');
fs.writeFileSync(N + '/W_lay_sized.dc.html', e.replace('start="layempty"', 'start="laysized"'));
console.log('ok');
