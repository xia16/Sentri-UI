// loads the engine's pure part for node: const E = require('./core.cjs')
const fs = require('fs'), path = require('path');
let s = fs.readFileSync(path.join(__dirname, 'unit34.js'), 'utf8'); s = s.slice(0, s.indexOf('function mountUnit(host)'));
module.exports = new Function(s + '; return { C, STR, TASKS, STEP, ROOM0, ROOMS, initial, reduce, renderMap, renderChrome, renderHover, renderCard, drawer, dock, hoverH, sheetH, use, taskOf, mark, sKey, stallIn, sowOf, roomLeft, stepLeft, todoOf, walkOf, thingsAt, isOpen, stopKeys, stopsLeft, thingLeft, thingAll, thingOpen, walkAll, walkOpen, walkDone, navOpen, HEAT_LOG, HOW, farStop, asksOf, penLevel, rcSubH, rcH, signsN, inHeat, leftOf, ahead, behind, side, openAt, sbarOn, rcOpen, rcFold, DUE };')();
