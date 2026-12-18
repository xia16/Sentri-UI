// Edit layout sits in the Farm view's top bar beside Select (the bottom bar keeps view controls only); said once, so it leaves the ··· menu
const fs = require('fs'); const f = process.argv[2] + '/ActLayout3JS.dc.html'; let s = fs.readFileSync(f, 'utf8');
const rep = (a, b) => { const k = s.split(a).length - 1; if (k !== 1) throw new Error('found ' + k + 'x: ' + a.slice(0, 70)); s = s.replace(a, b); };
rep(`    return this.ovTopCard(this.ovWhere(P, { fault: fault }) + this.ovBarSep() + tabs + '<span style="flex: 1;"></span>' + this.ovBtn(H.icon(H.I.select, 18) + L('Select'), 'select', !!O.selecting, { fontWeight: 600, padding: nw ? '0 10px' : '0 12px' }));`,
    `    const edl = this.FLOWMODE && u.mode === 'saved' ? this.ovBtn(H.icon('M4 20h4L19 9l-4-4L4 16v4Z M13.5 6.5l4 4', 18) + L('Edit layout'), 'vw:modeToggle', false, { padding: nw ? '0 10px' : '0 12px' }) : '';
    return this.ovTopCard(this.ovWhere(P, { fault: fault }) + this.ovBarSep() + tabs + '<span style="flex: 1;"></span>' + edl + this.ovBtn(H.icon(H.I.select, 18) + L('Select'), 'select', !!O.selecting, { fontWeight: 600, padding: nw ? '0 10px' : '0 12px' }));`);
rep(`row(I.moon, 'Night', 'vw:toNight') + (ed ? '' : '<div style="' + H.st({ height: '1px', background: K.line, margin: '4px 6px' }) + '"></div>' + row(I.edit, 'Edit layout', 'vw:modeToggle')) + '</div>';`,
    `row(I.moon, 'Night', 'vw:toNight') + (ed || this.FLOWMODE ? '' : '<div style="' + H.st({ height: '1px', background: K.line, margin: '4px 6px' }) + '"></div>' + row(I.edit, 'Edit layout', 'vw:modeToggle')) + '</div>';`);
fs.writeFileSync(f, s); console.log('ok');
