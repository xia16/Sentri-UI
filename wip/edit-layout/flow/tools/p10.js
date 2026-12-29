module.exports=[
["    if (k === 'spot') { const lane = +v;","    if (k === 'spot' && v === 'first') { this.flPlace({}, 'Add a lane'); return; }\n    if (k === 'spot') { const lane = +v;"],
["    if (F.add) {\n      const taken","    if (F.add && !g.lanes.length) { const p = this.flScr(rm, 260, g.v0 + 400); out.push(dot(p.x, p.y, 'data-fl=\"spot:first\"', 'Place the first lane here')); out.push(card('left:50%; margin-left:-170px; bottom:24px; padding:10px 16px; font-size:14px; font-weight:500; transform:translateX(-24px)', 'Pick a spot for the lane')); }\n    if (F.add && g.lanes.length) {\n      const taken"],
];
