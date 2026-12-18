const P=require('./pp.cjs');const R=String.raw;
P('flow.ed.js',[[R`<div style="padding:0 6px 8px; font-size:13px; color:' + mut + '">Drag one onto the pen</div>`,``]]);
P('flow.ui.js',[
[R`    gr.push({ name: 'Gestation', items: by(['gest', 'free', 'fstalls', 'gstalls', 'floorfed', 'esf']) }, { name: 'Farrowing', items: by(['crate', 'diag', 'swing', 'twin', 'ffarrow']) }, { name: 'Nursery', items: by(['nursery']) }, { name: 'Finishing', items: by(['grow']) }, { name: 'Boars and gilts', items: by(['gilt', 'boar']) }, { name: 'Sick pigs', items: by(['sick']) });
    return gr;`,
R`    const rest = [{ name: 'Gestation', items: by(['gest', 'free', 'fstalls', 'gstalls', 'floorfed', 'esf']) }, { name: 'Farrowing', items: by(['crate', 'diag', 'swing', 'twin', 'ffarrow']) }, { name: 'Nursery', items: by(['nursery']) }, { name: 'Finishing', items: by(['grow']) }, { name: 'Boars and gilts', items: by(['gilt', 'boar']) }, { name: 'Sick pigs', items: by(['sick']) }];
    // the room's own stage comes first (named by its section or the pens in it)
    const rr = this.flRoom(), sec = rr && rr.section ? (this.M().sections || []).find((s) => s.id === rr.section) : null, nm = ((sec && sec.name) || '') + ' ' + ((rr && rr.name) || '');
    const stage = /farrow/i.test(nm) ? 'Farrowing' : /gest/i.test(nm) ? 'Gestation' : /nurs/i.test(nm) ? 'Nursery' : /finish|grow/i.test(nm) ? 'Finishing' : /boar|gilt/i.test(nm) ? 'Boars and gilts' : /sick/i.test(nm) ? 'Sick pigs' : '';
    rest.sort((a, b) => (b.name === stage) - (a.name === stage));
    return gr.concat(rest);`]]);
