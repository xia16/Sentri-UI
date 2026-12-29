const fs = require('fs'); const N = process.argv[2];
const edit = (file, a, b) => { let s = fs.readFileSync(N + '/' + file, 'utf8'); if (s.indexOf(a) < 0) throw new Error(file + ' miss'); fs.writeFileSync(N + '/' + file, s.replace(a, b)); };
edit('flow.ui.js', `uses: [use], per: pre.per || 1, w: pre.w, l: pre.l, preset: pre.id });`, `uses: pre.id === 'wtf' ? ['Nursery', 'Finishing'] : [use], per: pre.per || 1, w: pre.w, l: pre.l, preset: pre.id });`);
edit('flow.ed.js', `uses: [this.flEdUseOf(pre)], per:`, `uses: pre.id === 'wtf' ? ['Nursery', 'Finishing'] : [this.flEdUseOf(pre)], per:`);
console.log('ok');
