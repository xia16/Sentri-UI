// viewfarm.cjs: another farm than the sample one in Farm view, for walks. The farm is put in through Edit layout, as a saved one comes in, and Done opens Farm view on it.
//   const { load } = require(process.env.FLOW + '/tools/viewfarm.cjs'); await U.farm(); await load(U, 'cases/farms/odd.json');
const fs = require('fs'), path = require('path');
exports.load = async (U, file) => {
  const j = JSON.parse(fs.readFileSync(path.isAbsolute(file) ? file : path.join(process.env.FLOW, file), 'utf8')); await U.edit();
  await U.peek((d) => { const f = window.__flow, M = f.M(); Object.keys(M).forEach((k) => delete M[k]); Object.assign(M, d); f.roomsIn = JSON.parse(JSON.stringify(M.rooms)); f.sample = false; f.sync('all'); f.histReset(); f.reframe(300); f.put({}); }, j.doc || j);
  await U.wait(1200); await U.press('Done', 2600);
};
