const { HEAD } = {}; const p = require('../../step1.cjs')(); const b = p.boards.find((x) => x.title === 'D, your pick');
module.exports = [{ v: 'D', n: 'heat', w: 390, h: b.h, m: b.m }];
