module.exports=[
["    el.innerHTML = html;\n    if (F.hold","    this.flRebuilding = true; el.innerHTML = html; this.flRebuilding = false;\n    if (F.hold"],
["    if (F.count && !F.countFocused) { F.countFocused = F.count.key; setTimeout(() => {","    if (typing === 'n') { const i = el.querySelector('[data-fl-in=\"n\"]'); if (i) { i.focus(); const l = i.value.length; try { i.setSelectionRange(l, l); } catch (e) { /* ignore */ } } }\n    if (F.count && !F.countFocused) { F.countFocused = F.count.key; setTimeout(() => {"],
["el.addEventListener('focusout', (e) => { const t = e.target;","el.addEventListener('focusout', (e) => { if (this.flRebuilding) return; const t = e.target;"],
["c.set(p.out || p.bad ? '#E3A79C' : sl ? '#A9B88F' : '#CCD3BF')","c.set(p.out || p.bad ? '#E3A79C' : sl ? '#B7C49E' : '#D6DCCA')"],
];
