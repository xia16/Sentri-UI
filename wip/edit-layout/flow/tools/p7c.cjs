const fs = require('fs'); const f = process.argv[2]; let s = fs.readFileSync(f, 'utf8');
const r = (a, b) => { if (s.indexOf(a) < 0) throw new Error('miss ' + a.slice(0, 70)); s = s.replace(a, b); };
r(`    if (label) this.say(label, key);
    const res = this.flRaw(ops);
    this.sync([r.id]);`, `    if (label) this.say(label, key);
    const fp = () => { const g = this.E.roomGeom(r, this.tmap()); return r.at ? [r.at.x, r.at.z, g.W, g.L].join(',') : ''; }, fp0 = fp();
    const res = this.flRaw(ops);
    this.sync([r.id]);
    // a room that grew: the walkways Sentri suggested follow it (drawn ones stay)
    if (fp() !== fp0 && this.pathDoc && this.pathDoc().some((p) => p.auto)) this.pathSuggest(true);`);
fs.writeFileSync(f, s); console.log('ok');
