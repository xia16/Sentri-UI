const fs=require('fs');let f=process.argv[2]+'/flow.ui.js';let s=fs.readFileSync(f,'utf8');
function rep(a,b){ const i=s.indexOf(a); if(i<0) throw new Error('missing: '+a.slice(0,70)); if(s.indexOf(a,i+1)>=0) throw new Error('twice: '+a.slice(0,70)); s=s.slice(0,i)+b+s.slice(i+a.length); }
rep(`this.E.applyOps(this.M(), [{ op: 'set_room_size', room: r.id, w: Math.round(Math.max(g.W, mn.w || 0)), l: Math.round(Math.max(g.L, mn.l || 0)) }], { mutate: true });`,
`const ops = [{ op: 'set_room_size', room: r.id, w: Math.round(Math.max(g.W, mn.w || 0)), l: Math.round(Math.max(g.L, mn.l || 0)) }];
    // a door nobody moved opens on the aisle nearest the middle, so it would jump when a lane is added: it is pinned where it stands
    const md = g.doors && g.doors.find((x) => x.main);
    if (md && !(Array.isArray(r.doors) && r.doors.length) && !(r.door && r.door.offset != null)) ops.push({ op: 'move_door', room: r.id, door: 'main', offset: Math.round(md.offset) });
    this.E.applyOps(this.M(), ops, { mutate: true });`);
fs.writeFileSync(f,s);
